# Aurora 2.0 — iOS signing + customisation suite

**Live site: <https://aurora-suite.vercel.app>** — the app, Studio, IPSW library,
Flash page, catalog, media transfer and downloads. **Free launch:** every feature
is unlocked until 100,000 people. A live counter is on the site. At 100,000,
and only when a payment route exists, the paid plan switches on automatically.
No card is needed now. Deployment details: `DEPLOY.md`.

**Web signing is off on the live site until a signer is attached.** The portable
Windows EXE bundles `zsign` and `ideviceinstaller`, so it signs and installs
locally with the user's own `.p12` and `.mobileprovision` over USB. The web app
still stores certificates and prepares jobs; it never fakes a signature.

Aurora is one product with two halves:

1. **Signing suite** — batch sign IPAs with your own certificate, replace icons, install over the air, watch for revocation, manage a shared certificate pool.
2. **Studio** — themes, live wallpaper previews, icons, fonts, widgets, lock-screen design, an AI-style theme generator, a tweak library with honest compatibility, and real file exports.
3. **Firmware** — every IPSW Apple published for iPhone 2G through iPhone X, with live signing status, plus a USB restore flow for the builds Apple still signs.

The web app is plain HTML/CSS/JS with no build step. Open `index.html` or run
`node dev-server.mjs`. The iOS app, the tweak, the Windows agent and the signing
service are separate deliverables in the same repository.

```
index.html                 the app (Studio lives at #/studio)
assets/                    CSS + vanilla JS modules (classic scripts, works over file://)
  studio-data.js           12 themes, 10 wallpaper engines, 25 tweaks, 8 widgets
  studio-engine.js         canvas renderer, icon renderer, generator, weather
  views-studio*.js         the nine Studio tabs + wiring
  views-ipsw.js            firmware library: every iPhone 2G–X, every build
  views-flash.js           USB restore flow with signing checks and backups
api/                       Vercel functions: proxy, catalog, IPSW index, manifests, admin
lib/                       shared API helpers (CORS, signer proxy, IPSW data)
catalog/ipsw.json          snapshot: 28 iPhone variants, 2,079 IPSW builds
backend/signer/            zsign service (Docker included)
backend/studio/            Studio API: accounts, themes, reviews, search, compat
ios/                       SwiftUI app + WidgetKit + Live Activity + keyboard extension
tweak/                     Theos rootless tweak source (template, labelled)
desktop/                   Electron USB agent (Windows EXE, macOS DMG)
docs/                      completion, compatibility, testing, API, launch kit, SEO
.github/workflows/         build-ipa, build-exe, build-dmg
scripts/                   catalog build + packaging with SHA-256
dist/, downloads/          generated ZIPs (rebuild with npm run package)
DEPLOY.md                  Vercel steps, env vars and limits
```

---

## Quick start

```bash
npm run dev                          # http://127.0.0.1:4173
npm run signer                       # signing service on :8787
npm run studio                       # Studio API on :8790
npm run build:iphone                 # rebuild iphone-tools.html from the list data
npm run package                      # rebuild every ZIP + checksums
npm run indexnow                     # submit the public pages after a deploy
```

Then open `http://127.0.0.1:4173/#/studio`, `#/ipsw` or `#/flash`.

## Search and guides

Search engines get six static pages with visible text and structured data:

- `/ios-signing.html` — sign an IPA with your own certificate and install it.
- `/transfer-media.html` — transfer photos and videos between iPhone and PC.
- `/flash-ios.html` — restore Apple-signed firmware over USB.
- `/iphone-tools.html` — 300 practical iPhone fixes with exact menu paths.
- `/guides.html` — the guide hub and feature finder.
- `/` — the live app with `WebSite` and `SoftwareApplication` JSON-LD.

`robots.txt` and `sitemap.xml` list the pages. The IndexNow key file and
`npm run indexnow` submit the URLs to Bing, Yandex and other IndexNow engines.
Google and Bing Search Console still need the owner's account for a sitemap
submission. The app search also finds pages, guides and apps by words such as
“sign”, “certificate”, “video”, “flash”, “battery” or “download”. See `docs/SEO.md`.

The in-app **iPhone 300** page has the same 300 items, a search box, 10 filters,
four working calculators, saved progress and links to the matching Aurora tool.
`npm run build:iphone` rebuilds the static page from `assets/js/iphone-data.js`.

This makes Aurora easy to crawl. No one can guarantee a top search result.

## Deploy to Vercel

One bundle holds the app and the API. No build step is needed. It is already
deployed at **<https://aurora-suite.vercel.app>** (Vercel project `aurora-suite`).

```bash
unzip downloads/Aurora/aurora-vercel.zip -d aurora
cd aurora
npx vercel link --yes --project aurora-suite
npx vercel deploy --prod --yes
```

The app, Studio, catalog and downloads work at once. `ADMIN_USER` and
`ADMIN_PASS` are set on the live project. Add `SIGNER_URL` in Vercel to turn on
signing; without it `/api/sign` returns 503 and never fakes a signature. Full
steps: `DEPLOY.md`.

Signing flow (your own certificate): **Certificates** → add `.p12` +
`.mobileprovision` → **Settings** → signer URL → **Signing studio** → drop IPAs
→ *Sign all and install*. The Windows portable EXE also bundles `zsign` and
`ideviceinstaller`, so it can sign and install locally with the user's own files.

Signing flow (users upload only an IPA): put one certificate in the signer pool
and set `SIGNER_URL`. A linked signer with `usePool` on, or with no local vault
certificate, signs with its own pool. The user drops an `.ipa` and presses
**Sign**; there is no certificate upload in the browser.

Free-launch flow: there is no paywall today. Media transfer allows 500 items at
any quality, Smart Flash is unlocked, ads are off, folder export works, and the
signing queue uses the fast lane. The **Premium** page and its price are hidden.

Automatic switch: the site counts one anonymous browser per 30 days in a Vercel
Blob store. At **100,000** the paid plan turns on by itself, but only when
`STRIPE_SECRET_KEY` or `PREMIUM_LICENCE_KEYS` is set. Until a payment route
exists, the site stays free and says so, so nobody is locked out with no way to
pay. Card checkout is hosted by Stripe; Aurora never sees a card number.

Studio flow: **Studio → Themes** → Apply → **Wallpapers** → Export 4K →
**Customise** → Icon pack ZIP → **AI Studio** → describe a look.

---

## What is real

| Area | Reality |
| --- | --- |
| Batch signing, icon replacement, OTA install | **Real.** `zsign` in `backend/signer`; the UI parses your IPA locally. Install shows one iOS confirmation per app — an OS limit. |
| IPSW library | **Real.** 2,079 builds for 28 iPhone variants up to iPhone X, from ipsw.me. Signed state is shown per build; links go to Apple's CDN. |
| Flash iOS over USB | **Real code path, not device-tested.** `idevicerestore` runs from the desktop agent, verifies Apple signing and SHA-256 first, and refuses unsigned builds. No iPhone was available here. |
| Downgrade without losing data | **Not supported by iOS.** An update to a signed newer build can keep data. A downgrade erases. Aurora says so before every restore. |
| Certificate rotation and revocation | **Real.** Expiry + your revocation feed; the browser merges the signer's state and rotates. Aurora ships no certificates. |
| Admin certificate pool | **Real.** Upload, list, block and unblock against `/api/admin/certs`. |
| Studio themes and wallpapers | **Real canvas rendering**, 4K PNG export, image import, video poster capture, playlists. |
| Media transfer | **Real.** During the free launch, 500 photos/videos per transfer at any quality. After the switch: 100 at Standard on free, 500 at any quality on Premium. Photos are re-encoded at the chosen quality; videos are copied as the original file. Export as a ZIP, or straight to a folder. iPhone import uses the supported Files → Share → Save route because iOS does not let a web page write to Photos. |
| Free launch and ads | **Real and automatic.** One anonymous count per browser per 30 days lives in Vercel Blob. Before 100,000 every gate is open and no ad shows. At 100,000, if `STRIPE_SECRET_KEY` or `PREMIUM_LICENCE_KEYS` is set, the £3/month plan, labelled ads for free users, limits and Smart Flash gate turn on by themselves. If no payment route is set, the site stays free and says why. |
| Icon packs | **Real PNG + ZIP export** and Shortcuts steps. iOS does not let an app replace SpringBoard icons. |
| Widgets | Live clock, calendar, battery and Open-Meteo weather in the web preview; a WidgetKit extension ships in `ios/`. |
| Studio API | **Real** scrypt auth, HMAC tokens, search, reviews, favourites, compatibility. Postgres schema + migrations included. |
| Tweak library | 25 entries, every one labelled with its install method. Nothing claims to be installed. |
| Live wallpaper system-wide | **Blocked by iOS.** Export a still or a Live Photo; the app says so. |
| System fonts, status bar, Control Centre | **Blocked without a jailbreak.** Previews only, clearly labelled. |
| Dynamic Island | Live Activity source included. The 13 Pro Max has a notch, so it shows on the Lock Screen. |
| Jailbreak for iOS 17–27 | **Does not exist.** The app says this. |

---

## Build the native deliverables

All three are built by GitHub Actions, because they need macOS and Windows
runners. The IPA is unsigned, so signing needs your own Apple certificate. The
repository is public: `github.com/uzairahm014/aurora-suite`.

Release **v2.0.0** holds the built binaries, the source bundles and the
checksums: <https://github.com/uzairahm014/aurora-suite/releases/tag/v2.0.0> —
the unsigned IPA, the portable EXE, the arm64 DMG, the six source ZIPs,
`DEPLOY.md` and `SHA256SUMS.txt`. The live site also serves the unsigned IPA
and the 83 MB Windows portable EXE directly, with no GitHub account.

| Deliverable | Workflow | Output |
| --- | --- | --- |
| IPA | `.github/workflows/build-ipa.yml` | unsigned `.ipa` (sign it with Aurora or your own profile) |
| EXE | `.github/workflows/build-exe.yml` | `Aurora-Portable-*.exe` |
| DMG | `.github/workflows/build-dmg.yml` | `Aurora-*.dmg` |

Push the repository, open **Actions**, run the workflow, download the artifact.
The IPA is unsigned. Sign it in Aurora with your own certificate; the workflows
never receive or store one.

Local builds:

```bash
cd ios && xcodegen generate && open Aurora.xcodeproj   # needs macOS + Xcode
cd desktop && npm install && npm run dist              # needs Windows for the EXE
cd tweak && make package                               # needs Theos, iOS 15–16 only
```

---

## Deliverables and checksums

`node scripts/package.mjs` rebuilds everything and writes:

| File | Contents |
| --- | --- |
| `downloads/Aurora/aurora-vercel.zip` | **the deployable site + API bundle, with the unsigned IPA and the portable EXE** |
| `downloads/Aurora/Aurora-unsigned.ipa` | arm64 app + widgets + keyboard, built on macOS; sign it before install |
| `downloads/Aurora/Aurora-Portable-2.0.0.exe` | Windows agent; bundles idevicerestore, ideviceinstaller and DLLs |
| `downloads/Aurora/Aurora-2.0.0-arm64.dmg` | Apple-silicon macOS agent |
| `downloads/Aurora/aurora-complete.zip` | every source file, docs and workflows |
| `dist/aurora-complete.zip` | same complete source, kept in `dist/` |
| `dist/aurora-frontend.zip` | same deploy bundle, kept in `dist/` |
| `downloads/Aurora/aurora-backend.zip` | API + signer + Studio API source |
| `dist/aurora-backend.zip` | same API archive, kept in `dist/` |
| `dist/aurora-ios-source.zip` | iOS app, widgets, Live Activity, keyboard |
| `dist/aurora-tweak-source.zip` | Theos tweak + prefs bundle |
| `downloads/Aurora/*.zip` | the six source ZIPs linked from the Downloads page |
| `downloads/Aurora/SHA256SUMS.txt` | hashes for the downloads folder (11 files: source, built binaries, bundle); committed to git and attached to the release |
| `SHA256SUMS.txt` | SHA-256 for every ZIP, verified by re-hashing |
| `MANIFEST.txt` | source tree listing |

None of the prebuilt binaries is code-signed: Windows SmartScreen and macOS
Gatekeeper will warn, and the IPA installs only after you sign it with a
certificate Apple trusts. The DMG is Apple silicon only. All three are attached
to the v2.0.0 GitHub release and to the workflow artifacts. The release also
carries the six source ZIPs, `DEPLOY.md` and `SHA256SUMS.txt`.

Checksums are calculated after packaging and then verified line by line. The
folder checksum file is committed at `downloads/Aurora/SHA256SUMS.txt` and
attached to the release, so the source and the hashes are both on GitHub. See
`docs/RELEASE.md` for the asset list and the verification command.

---

## Limits worth reading

1. **No jailbreak for iOS 26/27.** No public one exists. Studio labels rootless tweaks as unavailable.
2. **No certificate is bundled.** Harvested enterprise certificates are abuse and get revoked. Use your own.
3. **No App Store IPAs.** The library is 48 open-source projects plus a feed loader you control.
4. **iOS owns the wallpaper, icons, fonts and status bar.** Aurora exports files and Shortcuts plans for what iOS allows, and says when it cannot.
5. **Device testing did not happen here.** There is no iPhone, macOS or jailbreak host on the build machine. `docs/TESTING.md` separates what ran from what did not.
6. **Old iOS installs only while Apple signs them.** The IPSW library shows the real state. Aurora does not generate or reuse SHSH2 blobs and cannot make an unsigned build installable.

## What still needs the owner

These tasks need a phone, an Apple account or a paid certificate. Nothing in
this repo can finish them.

1. **Run it on a real iPhone.** Install the IPA with a free Apple ID, then check the install banner, the 44 px tap targets, the signing expiry date field, the ticked steps and the offline reload in iOS Safari. No code change is possible until you report what breaks.
2. **Trust the app on the phone.** Open Settings → General → VPN & Device Management → Developer App, tap your Apple ID, then Trust. Only a device shows this flow.
3. **Sign and notarise the Windows EXE.** Buy a code-signing certificate, add the signing details in `desktop/package.json`, then run the Build EXE workflow. Until then SmartScreen warns.
4. **Sign and notarise the macOS DMG.** Use an Apple Developer account, set the identity in the Build macOS DMG workflow, then run it again. Until then Gatekeeper warns.
5. **Paid developer account, if you want longer signatures.** With it, an app lasts 1 year instead of 7 days, and push notifications work. Add the account, then rebuild the signing docs.
6. **Attach a signer, if you want signing in the browser.** Deploy `aurora-signer` on a Docker host, then add `SIGNER_URL` in the Vercel project settings. Until then `/api/sign` returns 503, and the page says so.
7. **Decide the release tag policy.** `v2.1.0` was moved to stay level with `main`. From now on, tag once, after the last commit.

Full requirement-by-requirement status: `docs/COMPLETION.md`.
Compatibility: `docs/COMPATIBILITY.md`. API: `docs/API.md`.
