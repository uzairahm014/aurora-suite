# Deploy Aurora to Vercel

## Live deployment

| Item | Value |
| --- | --- |
| URL | <https://aurora-suite.vercel.app> |
| Vercel project | `aurora-suite` |
| Source | the `aurora-vercel.zip` bundle in this folder |
| State | App, Studio, catalog, IPSW library, downloads and API are live |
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
the API functions, the catalog, the source downloads and the unsigned IPA. It
has no build step and no dev scripts. The IPA is small (about 80 KB) and the
live Downloads page serves it with an **Unsigned** label. The EXE and DMG stay
beside the bundle: they are 82 MB and 100 MB, too large to upload with every
deploy. Get them from the v2.0.0 GitHub release or the workflow artifacts. The
release also holds the six source ZIPs, `DEPLOY.md` and `SHA256SUMS.txt`.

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

## Environment variables (optional)

Add these in *Vercel → Project → Settings → Environment Variables*:

| Name | What it does |
| --- | --- |
| `SIGNER_URL` | HTTPS address of your Aurora signer. Turns on `/api/sign`. |
| `SIGNER_TOKEN` | Sent to the signer as `x-aurora-token`. Use it when the signer sets the same value. |
| `ADMIN_USER` | Admin name for the certificate pool routes. |
| `ADMIN_PASS` | Admin password. Required in production; the default `1234` is local only. Set on the live project. |

After you add `SIGNER_URL`, open **Settings → Signing server** in the app and
press **Use this site's API**. The app then sends signing requests through your
Vercel deployment to the signer.

Vercel limits request bodies to about 4 MB. A normal IPA is much larger, so
point big uploads at the signer directly. The proxy is for small builds, job
status, manifests and the certificate pool.

## What works without a signer

- Every page and all nine Studio tabs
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
EXE and DMG). The copy inside the bundle lists the eight files that ship with
it: six ZIPs, `DEPLOY.md` and the unsigned IPA. A file cannot contain its own
hash, so the bundle is hashed only from the outside.

The 11-file folder checksum is committed at
`downloads/Aurora/SHA256SUMS.txt` and attached to release `v2.0.0`. The live
bundle serves its own 8-file copy at
<https://aurora-suite.vercel.app/downloads/Aurora/SHA256SUMS.txt>, because the
EXE, DMG and deploy ZIP are not in that bundle.

## Limits

- No certificate is included. Use your own `.p12` and `.mobileprovision`.
- No jailbreak exists for iOS 17–27. Studio labels this.
- The IPA, EXE and DMG need the GitHub workflows. See `README.md`.
