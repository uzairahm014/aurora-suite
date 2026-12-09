/* Aurora — shared helpers for the £3/month Premium plan. */
import { readBody } from './util.js';

export const PRICE = { amount: 300, currency: 'gbp', label: '£3', period: 'month' };

export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // server-to-server or a direct navigation
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  try {
    return new URL(origin).host === host;
  } catch (e) {
    return false;
  }
}

export async function bodyOf(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readBody(req, 64 * 1024);
  if (!raw.length) return {};
  try { return JSON.parse(raw.toString('utf8')); }
  catch (e) { throw new Error('Body must be JSON'); }
}

export function stripeKey() {
  return process.env.STRIPE_SECRET_KEY || '';
}

export function siteUrl(req) {
  if (process.env.SITE_URL) return String(process.env.SITE_URL).replace(/\/+$/, '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'aurora-suite.vercel.app').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return proto + '://' + host;
}

export async function stripeCall(path, opts = {}) {
  const key = stripeKey();
  if (!key) {
    const err = new Error('Card payments are not connected on this deployment yet.');
    err.status = 503;
    err.code = 'STRIPE_NOT_CONFIGURED';
    throw err;
  }
  const res = await fetch('https://api.stripe.com/v1' + path, Object.assign({}, opts, {
    headers: Object.assign({
      authorization: 'Bearer ' + key,
      'content-type': 'application/x-www-form-urlencoded'
    }, opts.headers || {}),
    signal: AbortSignal.timeout(15000)
  }));
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty */ }
  if (!res.ok) {
    const err = new Error((data && data.error && data.error.message) || ('Stripe returned ' + res.status));
    err.status = res.status === 401 ? 503 : 502;
    err.code = data && data.error && data.error.code;
    throw err;
  }
  return data;
}

export function subscriptionState(sub) {
  if (!sub || typeof sub !== 'object') return { active: false, until: null };
  const active = sub.status === 'active' || sub.status === 'trialing';
  const until = sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null;
  return {
    active,
    until,
    status: sub.status || 'unknown',
    subscriptionId: sub.id || '',
    customerId: typeof sub.customer === 'string' ? sub.customer : (sub.customer && sub.customer.id) || ''
  };
}
