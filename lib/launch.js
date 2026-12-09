/* Aurora — free-launch counter and the automatic Premium switch.
   One anonymous count per browser per 30 days. No accounts, no personal data.

   The count lives in a Vercel Blob store. Vercel connects it with OIDC, so
   there is no long-lived write token in this repository. Conditional writes
   with the blob ETag keep concurrent increments from losing a visit.

   Before 100,000 the whole app is free. At 100,000 the paid plan turns on
   automatically, but only when a payment route exists (Stripe or licence
   keys). Without a payment route the app stays free: never lock users out
   with no way to pay. */
import { get, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';

export const TARGET = 100000;
const PATH = 'launch/count.json';
const COOKIE = 'aurora_u';
const COOKIE_VALUE = 'v1';
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60;
const CACHE_MS = 15000;
let cache = { at: 0, value: null };

export function paymentsReady() {
  return !!(process.env.STRIPE_SECRET_KEY || process.env.PREMIUM_LICENCE_KEYS);
}

export function launchState(users, opts = {}) {
  const ready = opts.counterReady !== false;
  const count = Math.max(0, Math.floor(Number(users) || 0));
  const pay = opts.paymentsReady === undefined ? paymentsReady() : !!opts.paymentsReady;
  const reached = ready && count >= TARGET;
  const premiumLive = reached && pay;
  return {
    target: TARGET,
    users: ready ? count : 0,
    counterReady: ready,
    reached,
    paymentsReady: pay,
    premiumLive,
    freeAccess: !premiumLive,
    phase: premiumLive ? 'premium' : reached ? 'grace' : 'launch'
  };
}

function blobConfigured() {
  return !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

function isMissing(e) {
  return e instanceof BlobNotFoundError ||
    (e && (e.status === 404 || e.statusCode === 404)) ||
    /not found/i.test(String(e && e.message));
}

function isConflict(e) {
  return e instanceof BlobPreconditionFailedError ||
    (e && (e.status === 409 || e.status === 412 || e.statusCode === 409 || e.statusCode === 412)) ||
    /precondition|already exists|conflict|overwrite/i.test(String(e && e.message));
}

function validCount(n) {
  return Number.isFinite(n) && n >= 0;
}

async function readBlob() {
  /* useCache:false reads origin storage, so the value and ETag come from the
     same current version. A stale public CDN copy must never feed a write. */
  const got = await get(PATH, { access: 'public', useCache: false });
  if (!got || got.statusCode !== 200 || !got.stream) return null;
  const data = await new Response(got.stream).json();
  const n = Number(data && data.users);
  if (!validCount(n)) throw new Error('Counter data is invalid');
  return { users: Math.floor(n), etag: got.blob.etag };
}

export async function readCount() {
  if (!blobConfigured()) return { users: 0, ready: false };
  if (cache.value && Date.now() - cache.at < CACHE_MS) return cache.value;
  try {
    const current = await readBlob();
    const value = { users: current ? current.users : 0, ready: true };
    cache = { at: Date.now(), value };
    return value;
  } catch (e) {
    console.error('[launch] counter read failed:', e.message);
    return { users: 0, ready: false };
  }
}

async function bump() {
  for (let attempt = 0; attempt < 6; attempt++) {
    let current = null;
    try {
      current = await readBlob();
    } catch (e) {
      if (!isMissing(e)) throw e;
    }

    if (!current) {
      try {
        await put(PATH, JSON.stringify({ users: 1, updatedAt: new Date().toISOString() }), {
          access: 'public',
          addRandomSuffix: false,
          allowOverwrite: false,
          contentType: 'application/json',
          cacheControlMaxAge: 60
        });
        const value = { users: 1, ready: true };
        cache = { at: Date.now(), value };
        return value;
      } catch (e) {
        if (isConflict(e)) continue;
        throw e;
      }
    }

    const next = current.users + 1;
    try {
      await put(PATH, JSON.stringify({ users: next, updatedAt: new Date().toISOString() }), {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        ifMatch: current.etag,
        contentType: 'application/json',
        cacheControlMaxAge: 60
      });
      const value = { users: next, ready: true };
      cache = { at: Date.now(), value };
      return value;
    } catch (e) {
      if (isConflict(e)) continue;
      throw e;
    }
  }
  throw new Error('The launch counter is busy; try again later');
}

function hasSeenCookie(req) {
  return new RegExp('(?:^|;\\s*)' + COOKIE + '=' + COOKIE_VALUE + '(?:;|$)').test(String(req.headers.cookie || ''));
}

function cookieHeader(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const secure = proto === 'https' || !!req.headers['x-vercel-id'];
  return COOKIE + '=' + COOKIE_VALUE + '; Max-Age=' + COOKIE_MAX_AGE +
    '; Path=/; HttpOnly; SameSite=Lax' + (secure ? '; Secure' : '');
}

function looksLikeBot(req) {
  const ua = String(req.headers['user-agent'] || '');
  if (!ua) return true;
  return /bot|crawler|spider|preview|headless|monitor|curl|wget|python-requests|axios|facebookexternalhit/i.test(ua);
}

export async function readLaunch() {
  const c = await readCount();
  return launchState(c.users, { counterReady: c.ready });
}

export async function registerVisit(req) {
  if (!blobConfigured()) {
    return { launch: launchState(0, { counterReady: false }), counted: false, cookie: null };
  }
  if (hasSeenCookie(req) || looksLikeBot(req)) {
    return { launch: await readLaunch(), counted: false, cookie: null };
  }
  try {
    const value = await bump();
    return {
      launch: launchState(value.users, { counterReady: true }),
      counted: true,
      cookie: cookieHeader(req)
    };
  } catch (e) {
    console.error('[launch] counter write failed:', e.message);
    return { launch: await readLaunch(), counted: false, cookie: null };
  }
}
