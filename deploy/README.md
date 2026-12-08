# Aurora — deploy bundle

This folder is the complete Aurora site and API. It has no build step.
Deployment steps, environment variables and limits: `DEPLOY.md`.

## Contents

| Path | What it is |
| --- | --- |
| `index.html` | the app; Studio is at `#/studio` |
| `assets/` | CSS and the vanilla JS modules |
| `catalog/` | the open-source app index |
| `api/` | Vercel functions: health, catalog, sign proxy, manifests, admin |
| `lib/` | shared API helpers |
| `downloads/` | the six source ZIPs, `DEPLOY.md` and their checksums |
| `vercel.json` | functions and headers; no framework, no build |

## Deploy

```bash
npx vercel deploy --prod
```

Add `SIGNER_URL` to turn on signing. Add `ADMIN_USER` and `ADMIN_PASS` for the
certificate pool. Without a signer the API still answers, and signing returns
`503` — it never fakes a signature.

## Not in this bundle

The Docker signer, the Studio API, the iOS sources and the desktop agent are
separate. Get them from `downloads/`. This folder is deploy-only: it has no dev
server and no packaging script.
