# Deploy Aurora to Vercel

`aurora-vercel.zip` is the complete deployment bundle. It holds the web app,
the API functions, the catalog and every download file. It has no build step and
no dev scripts.

## Steps

1. Unzip the bundle:
   ```bash
   unzip aurora-vercel.zip -d aurora
   cd aurora
   ```
2. Deploy it:
   ```bash
   npx vercel deploy --prod
   ```
   The first run asks you to log in and create the project. Accept the defaults.
   If you import a Git repository instead, set *Framework Preset* to **Other**.
   `vercel.json` already sets `framework: null`, so no build command is used.
3. Open the deployment URL. The app, Studio, catalog and downloads work now.

## Environment variables (optional)

Add these in *Vercel → Project → Settings → Environment Variables*:

| Name | What it does |
| --- | --- |
| `SIGNER_URL` | HTTPS address of your Aurora signer. Turns on `/api/sign`. |
| `SIGNER_TOKEN` | Sent to the signer as `x-aurora-token`. Use it when the signer sets the same value. |
| `ADMIN_USER` | Admin name for the certificate pool routes. |
| `ADMIN_PASS` | Admin password. Required in production; the default `1234` is local only. |

After you add `SIGNER_URL`, open **Settings → Signing server** in the app and
press **Use this site's API**. The app then sends signing requests through your
Vercel deployment to the signer.

Vercel limits request bodies to about 4 MB. A normal IPA is much larger, so
point big uploads at the signer directly. The proxy is for small builds, job
status, manifests and the certificate pool.

## What works without a signer

- Every page and all nine Studio tabs
- Themes, wallpapers, icons, fonts, widgets, exports and the local AI generator
- The app catalog and `/api/catalog`
- Downloads and checksums
- `/api/health`, which reports `signing: false` truthfully

## What needs a signer

- Codesigning, icon replacement and install manifests
- The certificate pool and admin routes
- Revocation checks against your feed

The signer is a Docker service, not a serverless function. See
`downloads/aurora-signer.zip`. The Studio cloud API is a Node server too; run
`backend/studio/server.mjs` on a normal Node host if you want accounts and
shared themes. The app works without it.

## Check the files

```bash
sha256sum -c SHA256SUMS.txt
```

This folder's `SHA256SUMS.txt` lists the six source ZIPs, `DEPLOY.md` and
`aurora-vercel.zip`. The copy inside the bundle lists the seven files that ship
with it. A file cannot contain its own hash, so the bundle is hashed only from
the outside.

## Limits

- No certificate is included. Use your own `.p12` and `.mobileprovision`.
- No jailbreak exists for iOS 17–27. Studio labels this.
- The IPA, EXE and DMG need the GitHub workflows. See `README.md`.
