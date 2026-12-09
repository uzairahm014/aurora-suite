# API reference

Live front-end API: <https://aurora-suite.vercel.app/api/health>. Without
`SIGNER_URL` the signing and pool routes answer 503; the catalog, IPSW and
health routes work.

Two services ship with Aurora.

## 1. Studio API (`backend/studio`)

Base URL: `http://127.0.0.1:8790`. JSON only. Max body 256 KB.
Auth: `Authorization: Bearer <token>` from register/login. Tokens are HMAC-signed and last 7 days.

| Method | Path | Auth | Body / query | Returns |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | — | — | `{ok, service, version, themes, users}` |
| POST | `/api/auth/register` | — | `{email, password (8+), displayName?}` | `{token, user}` · 409 if taken |
| POST | `/api/auth/login` | — | `{email, password}` | `{token, user}` · 401 on mismatch |
| GET | `/api/me` | Bearer | — | `{user, favorites, preferences}` |
| GET | `/api/themes` | — | `?q=&category=&sort=popular\|rating\|new` | `{count, themes[]}` |
| GET | `/api/themes/:id` | — | — | `{theme, reviews[]}` |
| POST | `/api/themes` | Bearer | `{name, palette[2+ hex], category?, description?, wallpaper?, font?, icon?, tags?, priceCents?}` | `{theme}` · 400 on bad palette |
| POST | `/api/themes/:id/review` | Bearer | `{rating 1-5, body?}` | `{theme}` with new average |
| POST | `/api/themes/:id/favorite` | Bearer | — | `{favorited}` |
| POST | `/api/themes/:id/download` | optional | — | `{downloads, theme}` |
| POST | `/api/preferences` | Bearer | free-form object ≤ 8 KB | `{saved}` |
| GET | `/api/compat/:tweakId?ios=27` | — | — | `{known, ios, verdict, requirement, reason}` |

### Status codes

`200` ok · `201` created · `400` validation · `401` auth · `404` missing · `409` conflict · `429` rate limit (30 requests/min/IP on auth) · `500` never returned with a fake success.

### Example

```bash
curl -s -X POST http://127.0.0.1:8790/api/auth/register \
  -H 'content-type: application/json' \
  -d '{"email":"you@example.com","password":"supersecret123"}'

curl -s 'http://127.0.0.1:8790/api/themes?q=neon&sort=rating'
```

### Storage and scale

`data/db.json` is written atomically. The same shape exists as PostgreSQL DDL in
`backend/studio/schema.sql`; migrations are in `backend/studio/migrations/`.
Passwords use scrypt with a per-user salt; the token secret is generated once and
stored in `data/.secret`, or set `STUDIO_SECRET` in production.

## 2. Signer and Vercel proxy (`api/`, `backend/signer/`)

The root `api/` folder is the Vercel function tree. It imports shared helpers
from `lib/`. The same paths work when the signer runs directly.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/health` | pool size, `zsign` availability, revocation feed state |
| GET | `/api/ipsw?devices=1` | iPhone 2G–X variants from ipsw.me (10 min cache) |
| GET | `/api/ipsw?device=iPhone10,3` | every published build with size, SHA-256, Apple URL and `signed` flag |
| POST | `/api/sign` | multipart: `ipa`, optional `p12`, `provision`, `password`, `displayName`, `bundleId`, `icon`, `priority` |
| GET | `/api/jobs/:id` | job status, install URL |
| GET | `/manifest/:id` (proxy `/api/manifest/:id`) | generated `manifest.plist` |
| GET | `/api/certs` | pool metadata (no keys) |
| POST | `/api/certs` | user upload, optional token |
| POST | `/api/admin/certs` | Basic auth; uploads to the shared pool |
| POST | `/api/admin/certs/:id/block` | Basic auth; `{blocked:true\|false}` |

`/api/ipsw` needs no key and no signer. Metadata comes from ipsw.me; the IPSW
files stay on Apple's CDN. If ipsw.me is unreachable the route serves the
bundled `catalog/ipsw.json` snapshot with `stale:true`.

Env: `PORT`, `DATA_DIR`, `PUBLIC_BASE_URL`, `SIGNER_TOKEN`, `ADMIN_USER`,
`ADMIN_PASS`, `REVOCATION_FEED_URL`, `CERT_PASS_<id>`, `SIGN_CONCURRENCY`
(default 1). A `priority=1` form field puts a waiting job ahead of standard
jobs. `/api/health` shows the queue length. `/api/health` never reports
`zsign:true` unless `zsign` really runs.

## 3. Premium, launch counter and ads (`api/premium/`)

Monthly plan: £3 in GBP. The card is collected by Stripe Checkout on Stripe's
domain; Aurora receives only a session ID, a customer ID and a subscription ID.
No card data is stored.

**The live site is in its free launch.** Every feature is free until 100,000
people. One anonymous count per browser per 30 days is stored in Vercel Blob.
There is no account, IP address or personal data in the counter. The paid plan
turns on automatically at 100,000, but only when a payment route is set; without
one the site stays free (`phase: "grace"`).

| Method | Path | Auth | Body | Returns |
| --- | --- | --- | --- | --- |
| GET | `/api/premium/config` | — | — | `{price, checkout, licenceKeys, ads, limits, launch}` |
| GET | `/api/premium/launch` | — | — | `{launch:{target, users, counterReady, reached, paymentsReady, premiumLive, freeAccess, phase}}` |
| POST | `/api/premium/visit` | same origin | `{}` | `{counted, launch}` · sets the 30-day `aurora_u` cookie on the first visit |
| POST | `/api/premium/checkout` | same origin | `{plan:'premium'}` | `{url}` · 503 when `STRIPE_SECRET_KEY` is missing |
| POST | `/api/premium/verify` | same origin | `{sessionId}` or `{subscriptionId}` or `{key}` | `{ok, plan, until, subscriptionId, customerId}` · 402 when inactive |
| POST | `/api/premium/portal` | same origin | `{customerId}` | `{url}` to the Stripe billing portal |

Env: `STRIPE_SECRET_KEY`, `PREMIUM_LICENCE_KEYS`, `SITE_URL`,
`ADSENSE_CLIENT`, `ADSENSE_SLOT`, `SPONSOR_TEXT`, `SPONSOR_URL`.
The counter uses `BLOB_STORE_ID` and the short-lived `VERCEL_OIDC_TOKEN` from the
connected `aurora-launch` Vercel Blob store. A manual licence key is valid for 31
days. Premium gating in the browser is a convenience layer, not DRM; the server
checks every payment claim it receives.

`launch.phase` is `launch` before 100,000, `grace` at the milestone without a
payment route, and `premium` when the switch is real. A missing or failed
counter returns `counterReady:false` and keeps `freeAccess:true`.

**Never send Apple credentials.** There is no endpoint that accepts an Apple ID,
password or 2FA code, and the app does not ask for one.

## Errors

```json
{ "error": "Palette needs 2+ hex colours" }
```

Never a 200 with a fake result.
