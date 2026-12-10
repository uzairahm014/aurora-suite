# Search visibility

Aurora has six public pages:

| Page | Main search intent |
| --- | --- |
| `/` | Aurora, iOS signing suite, free iOS tools |
| `/ios-signing.html` | sign IPA, install IPA, certificate, mobileprovision, UDID |
| `/transfer-media.html` | transfer photos from iPhone, import videos, media quality |
| `/flash-ios.html` | flash iPhone, restore IPSW, Apple-signed firmware |
| `/iphone-tools.html` | iPhone tips, battery health, free storage, Wi-Fi help, iPhone 250 |
| `/guides.html` | Aurora guides and feature finder |

Each page has a unique title, description, canonical URL, Open Graph tags,
visible text, and JSON-LD (`WebPage`, `HowTo`, `FAQPage` or `CollectionPage`).
The app is a JavaScript shell, so these static pages give crawlers readable
content and a direct path into the app. `cleanUrls` is off in `vercel.json`, so
the canonical `.html` URLs return 200 directly instead of redirecting.

## Files

- `robots.txt` allows the public pages and blocks `/api/`.
- `sitemap.xml` lists all six pages.
- `4f9a2c7e8b1d6a3f5e0c9b7d2a6f4c81.txt` is the IndexNow key file.
- `scripts/indexnow.mjs` submits the six URLs after a deploy.
- `assets/js/iphone-data.js` is the one list behind the static page and the app.
- `scripts/build-iphone-page.mjs` rebuilds `iphone-tools.html`; run `npm run build:iphone`.
- `assets/pages.css` styles the static pages.
- `index.html` has the live app, `WebSite` and `SoftwareApplication` JSON-LD.

## After a deploy

1. Check that the pages return 200:
   ```bash
   for p in / /ios-signing.html /transfer-media.html /flash-ios.html /iphone-tools.html /guides.html /sitemap.xml /robots.txt; do
     curl -s -o /dev/null -w "$p %{http_code}\n" "https://aurora-suite.vercel.app$p"
   done
   ```
2. Check the key file:
   ```bash
   curl -s https://aurora-suite.vercel.app/4f9a2c7e8b1d6a3f5e0c9b7d2a6f4c81.txt
   ```
3. Submit the URLs:
   ```bash
   npm run indexnow
   ```
   A `200` or `202` means the engine accepted the request. It does not mean the
   page is indexed yet.
4. In Google Search Console and Bing Webmaster Tools, add the site and submit
   `https://aurora-suite.vercel.app/sitemap.xml`. These need the owner's account.

## What this can and cannot do

This makes the pages easy to crawl, links them from the app and the guides, and
notifies IndexNow engines. It cannot guarantee a first result, a top-ten result,
or a time. Google decides its own rankings. Backlinks, useful content, time and
real users matter more than meta tags.

Do not buy fake traffic, fake reviews or link spam. The live counter is a reach
number, not a ranking signal, and inflating it works against the product.
