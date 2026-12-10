# Deploy Aurora to Vercel

## Live deployment

| Item | Value |
| --- | --- |
| URL | <https://aurora-suite.vercel.app> |
| Vercel project | `aurora-suite` |
| Source | the `aurora-vercel.zip` bundle in this folder |
| State | App, Studio, catalog, IPSW library, media transfer, iPhone 250, downloads, guides and API are live |
| Launch | **All features free until 100,000 people.** The counter is live in Vercel Blob |
| Signing | Off — no `SIGNER_URL` is set; `/api/sign` returns 503 on purpose |
| Admin | `ADMIN_USER` and `ADMIN_PASS` are set in Vercel; the pool needs a signer |

To publish a new bundle, unzip it, link the project once, then deploy:

```bash
unzip aurora-vercel.zip -d aurora
cd aurora
npx vercel link --yes --project aurora-suite
npx vercel deploy --prod --yes
```

`aurora-vercel.zip` is the complete deployment bundle. It holds the web app,
the six searchable pages, the IndexNow key file, the API functions, the
catalog, the source downloads, the unsigned IPA and the Windows portable EXE. It has no build step and no dev scripts. The live
Downloads page serves the IPA with an **Unsigned** label and the EXE with a
**Portable** label, so a user needs no GitHub account. The deployment is about
under Vercel's 100 MB Hobby upload limit. The 100 MB macOS DMG stays on
the public v2.0.0 GitHub release with the six source ZIPs, `DEPLOY.md` and
`SHA256SUMS.txt`.

## Steps

1. Unzip the bundle. Run this in the folder that holds `aurora-vercel.zip`
   (`downloads/Aurora/` in the repo):
   ```bash
   unzip aurora-vercel.zip -d aurora
   cd aurora
   ```
2. Link and deploy it:
   ```bash
   npx vercel link --yes --project aurora-suite
   npx vercel deploy --prod --yes
   ```
   If you make a new project instead, the first run asks you to log in and create
   it. Accept the defaults. If you import a Git repository, set *Framework Preset*
   to **Other**. `vercel.json` already sets `framework: null`, so no build command
   is used.
3. Open the deployment URL. The app, Studio, catalog, IPSW library and downloads
   work now. `/api/ipsw` needs no key and falls back to the bundled snapshot if
   ipsw.me is unreachable.

## Search files

The public pages are `/ios-signing.html`, `/transfer-media.html`,
`/flash-ios.html`, `/iphone-tools.html` and `/guides.html`. `sitemap.xml` lists
all six URLs including the app root.
`robots.txt` allows them and blocks `/api/`. Every page has a canonical URL and
JSON-LD. The root `index.html` has `WebSite` and `SoftwareApplication` data.

The file `4f9a2c7e8b1d6a3f5e0c9b7d2a6f4c81.txt` is the IndexNow key. It must be
live before submission. After a deploy:

```bash
npm run indexnow
```

A `200` or `202` means the engine accepted the request. It does not mean the
pages are indexed. Add the site to Google Search Console and Bing Webmaster
Tools and submit `https://aurora-suite.vercel.app/sitemap.xml`. Those accounts
belong to the owner. Full notes: `docs/SEO.md`.

## Environment variables (optional)

Add these in *Vercel → Project → Settings → Environment Variables*:

| Name | What it does |
| --- | --- |
| `SIGNER_URL` | HTTPS address of your Aurora signer. Turns on `/api/sign`. |
| `SIGNER_TOKEN` | Sent to the signer as `x-aurora-token`. Use it when the signer sets the same value. |
| `ADMIN_USER` | Admin name for the certificate pool routes. |
| `ADMIN_PASS` | Admin password. Required in production; the default `1234` is local only. Set on the live project. |
| `STRIPE_SECRET_KEY` | Turns on the £3/month hosted checkout and the billing portal. Without it the Upgrade page says card checkout is not connected. |
| `PREMIUM_LICENCE_KEYS` | Comma-separated manual keys. Each key unlocks Premium for 31 days. Use this when you sell keys yourself. |
| `SITE_URL` | Optional canonical site URL for Stripe return links. Defaults to the request host. |
| `ADSENSE_CLIENT` | Optional AdSense publisher ID (`ca-pub-…`). Without it the app shows its own labelled house ads. |
| `ADSENSE_SLOT` | AdSense ad-slot ID that goes with the client ID. |
| `SPONSOR_TEXT` / `SPONSOR_URL` | Optional sold sponsor line for the ad strip. |
| `BLOB_STORE_ID` | Set automatically by the `aurora-launch` Vercel Blob connection. The SDK uses it with the short-lived OIDC token. Do not paste a read-write token into the repo. |

After you add `SIGNER_URL`, open **Settings → Signing server** in the app and
press **Use this site's API**. The app then sends signing requests through your
Vercel deployment to the signer. Each user then uploads **their own** `.p12` and
`.mobileprovision` in **Certificates**, or signs with the pool on the signer.

## Free launch, counter and automatic switch

The live project has a Vercel Blob store named `aurora-launch`. It is connected
to `aurora-suite` with OIDC. Vercel adds `BLOB_STORE_ID`; the short-lived
`VERCEL_OIDC_TOKEN` authenticates each function call. The dependency is
`@vercel/blob` in `deploy/package.json` (and the root `package.json`).

`api/premium/[action].js` now also serves `GET /api/premium/launch` and
`POST /api/premium/visit`. No extra serverless function was added, so the
Hobby 12-function limit still fits. Every visit sets an `HttpOnly` cookie
`aurora_u` for 30 days. The first visit from a browser increments the blob;
reloads and the cookie are free. No account, IP address or personal data is
stored. The counter is an approximate reach number, not a billing meter.

Until **100,000** users:

- every gate is open: 500 media items, all qualities, folder export, Smart
  Flash, four signing jobs and priority;
- no ad is shown;
- the Premium page and its price are hidden.

At 100,000 the next config poll flips the site automatically. The switch needs a
real payment route:

- with `STRIPE_SECRET_KEY` or `PREMIUM_LICENCE_KEYS`, `premiumLive` becomes true
  and the £3/month plan, free-user ads, 100-item/Standard limits and Premium
  gates turn on;
- without either, the site enters `grace`: it shows the 100,000 milestone but
  **keeps every feature free**. This prevents a lockout with no way to pay.

If the Blob read fails, the site fails open: it stays free and shows the counter
as connecting. It never invents a number and never turns Premium on from a
missing count. Reconnect the store with:

```bash
npx vercel storage connect aurora-launch --project aurora-suite --yes
```

## Premium, ads and media transfer (after the switch)

When the launch ends and a payment route is set, the free plan shows a labelled
ad strip, runs one signing job at a time, and moves up to 100 photos or videos
per transfer at Standard (80%) quality. Aurora Premium is £3 per month and
removes the ads, raises the batch to 500, unlocks Original/High/Standard/Small
quality, unlocks Smart Flash for Apple-signed restores, and sends `priority=1`
to the signer queue.

Card checkout is **off until you set `STRIPE_SECRET_KEY`**. The checkout is a
Stripe-hosted subscription at £3/month in GBP; the card data goes to Stripe, not
to Aurora. If you do not want Stripe, sell keys yourself and set
`PREMIUM_LICENCE_KEYS`. The Premium page, licence checks and server routes all
work without either, but they will say that checkout is not connected.

Ads use AdSense only when both `ADSENSE_CLIENT` and `ADSENSE_SLOT` are set.
Until then the strip shows Aurora's own labelled house ads (Premium, the Windows
agent and the source). A sold sponsor line can be set with `SPONSOR_TEXT` and
`SPONSOR_URL`. Ads are off during the free launch.

Premium does not make iOS installs faster than Apple allows. It runs up to four
jobs at once and gives the job priority when the signer is busy; the iOS install
download is still controlled by iOS.

**Privacy:** Aurora never asks for, stores or forwards an Apple ID email,
password or two-factor code. A `.p12` is a certificate file, not an account
login. There is deliberately no route that sends user credentials to the site
owner.

Vercel limits request bodies to about 4 MB. A normal IPA is much larger, so
point big uploads at the signer directly. The proxy is for small builds, job
status, manifests and the certificate pool.

## What works without a signer

- Every page and all nine Studio tabs
- Media transfer (browser-side), the live launch counter and the automatic switch
- The five searchable guide pages, sitemap, robots file and IndexNow key
- Themes, wallpapers, icons, fonts, widgets, exports and the local AI generator
- The IPSW library (2,079 builds, live signing status when ipsw.me answers)
- The Flash page; actual USB work needs the desktop agent and a signed build
- The app catalog and `/api/catalog`
- Downloads and checksums
- `/api/health`, which reports `signing: false` truthfully

## What needs a signer

- Codesigning, icon replacement and install manifests
- The certificate pool and admin routes
- Revocation checks against your feed

The signer is a Docker service, not a serverless function. See the
`aurora-signer.zip` archive in `downloads/Aurora/`. The Studio cloud API is a Node server too; run
`backend/studio/server.mjs` on a normal Node host if you want accounts and
shared themes. The app works without it.

## Check the files

```bash
sha256sum -c SHA256SUMS.txt
```

This folder's `SHA256SUMS.txt` lists the six source ZIPs, `DEPLOY.md`,
`aurora-vercel.zip` and any built IPA/EXE/DMG beside it (11 files with the IPA,
EXE and DMG). The copy inside the bundle lists the nine files that ship with
it: six ZIPs, `DEPLOY.md`, the unsigned IPA and the portable EXE. A file cannot
contain its own hash, so the bundle is hashed only from the outside.

The 11-file folder checksum is committed at
`downloads/Aurora/SHA256SUMS.txt` and attached to release `v2.0.0`. The live
bundle serves its own 9-file copy at
<https://aurora-suite.vercel.app/downloads/Aurora/SHA256SUMS.txt>, because the
DMG and deploy ZIP are not in that bundle.

## Limits

- No certificate is included. Use your own `.p12` and `.mobileprovision`.
- No jailbreak exists for iOS 17–27. Studio labels this.
- The IPA, EXE and DMG come from the GitHub workflows. See `README.md`.
