/* One serverless function for the £3/month plan. Vercel Hobby allows 12
   functions per deployment, so config, checkout, verify and portal share this
   router instead of taking four slots. */
import crypto from 'node:crypto';
import { cors, json } from '../../lib/util.js';
import { PRICE, bodyOf, sameOrigin, siteUrl, stripeCall, stripeKey, subscriptionState } from '../../lib/premium.js';
import { readLaunch, registerVisit } from '../../lib/launch.js';

const KEY_DAYS = 31;
const ACTIONS = new Set(['config', 'checkout', 'verify', 'portal', 'launch', 'visit']);

function safeEqual(a, b) {
  const x = Buffer.from(String(a), 'utf8');
  const y = Buffer.from(String(b), 'utf8');
  if (x.length !== y.length) return false;
  return crypto.timingSafeEqual(x, y);
}

function keyList() {
  return String(process.env.PREMIUM_LICENCE_KEYS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function config(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'GET only' });
  const launch = await readLaunch();
  json(res, 200, {
    ok: true,
    price: PRICE,
    checkout: !!stripeKey(),
    licenceKeys: !!process.env.PREMIUM_LICENCE_KEYS,
    provider: stripeKey() ? 'stripe' : null,
    ads: {
      adsenseClient: process.env.ADSENSE_CLIENT || '',
      adsenseSlot: process.env.ADSENSE_SLOT || '',
      sponsorText: process.env.SPONSOR_TEXT || '',
      sponsorUrl: process.env.SPONSOR_URL || ''
    },
    limits: { free: 100, premium: 500 },
    launch,
    note: 'Card details are taken by the hosted checkout. Aurora never receives card numbers or Apple ID credentials.'
  });
}

async function launchState(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'GET only' });
  json(res, 200, { ok: true, launch: await readLaunch() });
}

async function visit(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  /* The browser sends Origin on a same-origin POST. Requiring it rejects
     simple scripted hits that do not pretend to be the site. The counter is
     still approximate: a spoofed Origin or a fresh cookie can add one. */
  if (!req.headers.origin || !sameOrigin(req)) {
    return json(res, 403, { error: 'This endpoint only accepts requests from the Aurora site' });
  }
  const out = await registerVisit(req);
  if (out.cookie) res.setHeader('set-cookie', out.cookie);
  json(res, 200, { ok: true, counted: !!out.counted, launch: out.launch });
}

async function checkout(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'This endpoint only accepts requests from the Aurora site' });
  if (!stripeKey()) {
    return json(res, 503, {
      error: 'Card checkout is not connected yet. Set STRIPE_SECRET_KEY in Vercel, or use a licence key.',
      code: 'STRIPE_NOT_CONFIGURED'
    });
  }
  const body = await bodyOf(req).catch(() => ({}));
  if (body.plan && body.plan !== 'premium') return json(res, 400, { error: 'Unknown plan' });

  const site = siteUrl(req);
  const form = new URLSearchParams();
  form.set('mode', 'subscription');
  form.set('success_url', site + '/?premium_session={CHECKOUT_SESSION_ID}#/premium');
  form.set('cancel_url', site + '/#/premium');
  form.set('allow_promotion_codes', 'true');
  form.set('billing_address_collection', 'auto');
  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', 'gbp');
  form.set('line_items[0][price_data][unit_amount]', '300');
  form.set('line_items[0][price_data][recurring][interval]', 'month');
  form.set('line_items[0][price_data][product_data][name]', 'Aurora Premium');
  form.set('line_items[0][price_data][product_data][description]', 'No ads, 500-item media transfers, all quality levels, Smart Flash and a priority signing lane.');
  form.set('subscription_data[metadata][plan]', 'aurora_premium');
  form.set('metadata[plan]', 'aurora_premium');

  const session = await stripeCall('/checkout/sessions', { method: 'POST', body: form.toString() });
  if (!session.url) return json(res, 502, { error: 'Stripe did not return a checkout URL' });
  json(res, 200, { ok: true, url: session.url, id: session.id });
}

async function verify(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'This endpoint only accepts requests from the Aurora site' });

  let body;
  try { body = await bodyOf(req); }
  catch (e) { return json(res, 400, { error: e.message }); }

  if (body.key) {
    const keys = keyList();
    if (!keys.length) {
      return json(res, 503, {
        error: 'No licence keys are configured on this deployment. Set PREMIUM_LICENCE_KEYS, or use card checkout.',
        code: 'NO_LICENCE_KEYS'
      });
    }
    if (!keys.find((k) => safeEqual(k, body.key))) {
      return json(res, 402, { error: 'That licence key is not valid', code: 'BAD_KEY' });
    }
    return json(res, 200, {
      ok: true, active: true, plan: 'premium', source: 'key',
      until: new Date(Date.now() + KEY_DAYS * 86400000).toISOString()
    });
  }

  if (body.sessionId) {
    if (!/^cs_(test_|live_)?[A-Za-z0-9_]+$/.test(String(body.sessionId))) {
      return json(res, 400, { error: 'Invalid checkout session ID' });
    }
    const session = await stripeCall('/checkout/sessions/' + encodeURIComponent(body.sessionId) + '?expand[]=subscription');
    let sub = session.subscription;
    if (typeof sub === 'string') sub = await stripeCall('/subscriptions/' + encodeURIComponent(sub));
    const st = subscriptionState(sub);
    const paid = session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
    if (!st.active || !paid) {
      return json(res, 402, { ok: false, active: false, error: 'That checkout is not a paid, active subscription', status: st.status });
    }
    return json(res, 200, {
      ok: true, active: true, plan: 'premium', source: 'stripe',
      until: st.until, subscriptionId: st.subscriptionId, customerId: st.customerId, status: st.status
    });
  }

  if (body.subscriptionId) {
    if (!/^sub_[A-Za-z0-9_]+$/.test(String(body.subscriptionId))) {
      return json(res, 400, { error: 'Invalid subscription ID' });
    }
    const sub = await stripeCall('/subscriptions/' + encodeURIComponent(body.subscriptionId));
    const st = subscriptionState(sub);
    if (!st.active) {
      return json(res, 402, {
        ok: false, active: false,
        error: 'This subscription is ' + st.status + '. Premium stays on until the paid period ends.',
        status: st.status, until: st.until
      });
    }
    return json(res, 200, {
      ok: true, active: true, plan: 'premium', source: 'stripe',
      until: st.until, subscriptionId: st.subscriptionId, customerId: st.customerId,
      status: st.status, cancelAtPeriodEnd: !!sub.cancel_at_period_end
    });
  }

  return json(res, 400, { error: 'Send a checkout session, a subscription ID or a licence key' });
}

async function portal(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'This endpoint only accepts requests from the Aurora site' });
  if (!stripeKey()) return json(res, 503, { error: 'Billing is not connected on this deployment yet.', code: 'STRIPE_NOT_CONFIGURED' });

  const body = await bodyOf(req).catch(() => ({}));
  if (!/^cus_[A-Za-z0-9_]+$/.test(String(body.customerId || ''))) {
    return json(res, 400, { error: 'A valid billing customer is required' });
  }
  const form = new URLSearchParams();
  form.set('customer', body.customerId);
  form.set('return_url', siteUrl(req) + '/#/premium');
  const session = await stripeCall('/billing_portal/sessions', { method: 'POST', body: form.toString() });
  if (!session.url) return json(res, 502, { error: 'Stripe did not return a billing portal URL' });
  json(res, 200, { ok: true, url: session.url });
}

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const action = String((req.query && req.query.action) || '').toLowerCase();
  if (!ACTIONS.has(action)) return json(res, 404, { error: 'Unknown premium action' });
  try {
    if (action === 'config') return await config(req, res);
    if (action === 'launch') return await launchState(req, res);
    if (action === 'visit') return await visit(req, res);
    if (action === 'checkout') return await checkout(req, res);
    if (action === 'verify') return await verify(req, res);
    if (action === 'portal') return await portal(req, res);
  } catch (e) {
    json(res, e.status || 502, { error: e.message, code: e.code || 'PREMIUM_FAILED' });
  }
}
