# Aurora 2.0 — requirement completion report

Target: **iPhone 13 Pro Max · iOS 27 · 120 Hz ProMotion · OLED.**
Project date: 10 December 2026.

Legend:

| Mark | Meaning |
| --- | --- |
| **TESTED** | Implemented and exercised in this build, with evidence in `docs/TESTING.md`. |
| **SOURCE** | Implemented and compiled/checked only as far as this machine allows. Not run on an iPhone or a jailbroken device. |
| **PARTIAL** | A working subset exists; the rest needs an Apple entitlement, a jailbreak or hardware. |
| **BLOCKED** | iOS does not allow it. A labelled alternative exists where possible. |
| **N/A** | Not applicable to iOS. |

No item is marked TESTED without a check that actually ran.

---

## A. Previous prompt — signing suite

| Requirement | Status | Evidence / limit |
| --- | --- | --- |
| Batch IPA drop, queue, sign and install | **PARTIAL** | IPA parsing, queue and the signer API ran; a real codesign did not. `zsign` + a certificate are missing here, so the signer returns 501 correctly. |
| Icon replacement before signing | **PARTIAL** | `-I` wiring and the icon payload are in place; no signed IPA was produced to confirm the icon on a device. |
| Certificate vault, expiry, rotation | **TESTED** | Generated `.p12` + profile parsed; newest cert wins; revoked cert falls back. |
| Auto-refresh / revocation | **TESTED** | Signer feed (`REVOCATION_FEED_URL`) marks certs revoked; browser merges state and rotates. |
| Admin cert upload and pool | **TESTED** | `/api/admin/certs` upload, list, block and unblock exercised with curl. |
| Backend for Vercel | **TESTED** | `downloads/Aurora/aurora-backend.zip`; every route exercised on a local Vercel stand-in. |
| Windows EXE | **TESTED** (build) | Local `electron-builder` build on 12 December produced an 82,807,614-byte portable EXE, SHA-256 `bc8afafa…`. It carries `zsign.exe`, `idevicerestore`, `ideviceinstaller` and their DLLs (56 files), plus the free-launch UI and the 300-item iPhone guide. It adds the 400 MB ZIP part export, the Wired and Wi-Fi card, the private Wi-Fi link and the checked USB camera-roll copy. It leaves out the download archives the live site serves, so it is smaller than the 11 December build. The headless run `Aurora.exe --smoke-test` wrote `SMOKE_OK electron=33.4.11 node=20.18.3 tools=true share=true` and exited 0. This build is live: the site and release `v2.0.0` both serve the 82,807,614-byte file, re-downloaded and re-hashed on 12 December. The app was not run on a test phone; no certificate or iPhone was available. It is not code-signed, so SmartScreen warns. |
| iOS IPA | **TESTED** (build) / install not run | Run `48214000867` built the unsigned IPA on `macos-15`: 81,641 B, arm64, widgets and keyboard bundled. Install needs an Apple certificate and an iPhone; neither was available. |
| App library | **TESTED** | 48 curated open-source entries + feed loader. No scraped App Store binaries. |
| Jailbreak for iOS 26/27 | **BLOCKED** | No public jailbreak. Page states this. |

---

## B. This prompt — customisation ecosystem

| # | Requirement | Status | What exists / why not |
| --- | --- | --- | --- |
| 2 | iPhone 13 Pro Max, iOS 27, 120 Hz, OLED, portrait + landscape, light + dark | **TESTED** (web) / **SOURCE** (app) | Every Studio surface is responsive and tested at 390×844 and 1440×900; frame-rate probe measures the real refresh rate. iOS app uses universal layouts. |
| 2 | Label every install method | **TESTED** | Six requirement tags (Stock, Shortcuts, TrollStore, Rootless, Rootful, Blocked) shown on every tweak, with a reason. |
| 3 | Live wallpaper engine (10 effects, particles, waves, neon, weather/time reactive, depth, import, 4K export, playlists, schedules) | **PARTIAL** | Engine, preview, 4K PNG export, image import, video poster capture, playlist, schedule plan, time-reactive palette and weather-reactive palette (live Open-Meteo reading shifts the colours) are **tested**. Setting an animated wallpaper system-wide is **BLOCKED** by iOS; Aurora exports stills and Shortcuts steps. |
| 4 | Font library, previews, pairing, size/tracking, TTF import | **TESTED** | 14 system faces, live preview, sliders, pairing, real `FontFace` import. System-wide replacement is **BLOCKED** without privilege. |
| 5 | Icon packs, shapes, glass/neon/3D/mono, dock preview, theme import/export, one-tap apply | **PARTIAL** | Icon renderer, 12-icon PNG pack ZIP, home-screen mockup export, theme JSON export/import all **tested**. Replacing SpringBoard icons is **BLOCKED**; the Shortcuts launcher route is documented in the ZIP. |
| 6 | Fluid UI, spring/elastic motion, glassmorphism, particles, 120 Hz | **TESTED** | Canvas engine capped at ~80 fps to stay smooth on 120 Hz panels; `prefers-reduced-motion` respected; animation stops when the canvas leaves the page. |
| 7 | Lock screen editor (clock font/size/position/colour, widget row, depth, export) | **TESTED** (preview/export) | Real 1170×2532 export. System clock and widgets cannot be replaced by an app: **BLOCKED**, stated in the UI. |
| 8 | Widgets with genuine data (clock, weather, battery, calendar, system) | **TESTED** (web preview) / **SOURCE** (WidgetKit) | Weather uses live Open-Meteo data (verified: London 10 °C, Cloudy); battery uses the Battery API; clock/calendar are live. WidgetKit extension source included. |
| 9 | Control Centre and status bar | **BLOCKED** / preview | No public API allows an app to restyle either. Preview + explanation shown. Rootless tweak source is the only path. |
| 10 | Tweak library, 20 categories, full metadata, search, enable/disable | **TESTED** | 25 entries, 20 categories, search, filters, per-tweak sheet with version, author, dependencies, options, install and uninstall text. Toggles record a plan — never a fake install. |
| 11 | Gestures (back tap, swipes, double/triple tap, haptics) | **PARTIAL** | Customise tab lists every gesture with its requirement badge. Back Tap and Shortcuts actions are real iOS features and documented. Edge and shake gestures need rootless: **BLOCKED**. No gesture injection is implemented. |
| 12 | Sounds and haptics | **PARTIAL** | Six generated tones play through WebAudio; vibration patterns fire through the Vibration API where the browser exposes it. No sample library, no charging-sound hook (iOS gives no API), and ringtone export is a GarageBand path, not an in-app export. |
| 13 | Safari and keyboard customisation | **PARTIAL** | Safari guidance and a start-page plan, but no visual builder. Keyboard extension source included (`ios/AuroraKeyboard`), **SOURCE** only. |
| 14 | Automation engine | **PARTIAL** | Schedule sheet, five automation presets, saved plans, JSON export and copied Shortcuts steps all work. Execution happens in the Shortcuts app; an app cannot run these in the background. |
| 15 | AI assistant that generates themes, palettes, configs, diagnosis | **PARTIAL** | Local deterministic generator (no fake API) **tested** — it produces palette, font, icon style, wallpaper and a config. Optional OpenAI-compatible proxy endpoint for a model. No bundled LLM weights. |
| 16 | Theme store: free, premium-ready, reviews, ratings, favourites, import/export | **TESTED** | 12 bundled themes, ratings/reviews stored locally, favourites, import/export. Server API adds real accounts, reviews and favourites. Premium is a `priceCents` field, no payment processor. |
| 17 | Premium futuristic UI, 9 main tabs, iPhone responsive | **TESTED** | Discover, Themes, Wallpapers, Tweaks, Fonts, Widgets, Customise, AI Studio, Settings; no horizontal overflow at 390 px. |
| 18 | Backend: accounts, auth, theme DB, search, uploads, preferences, admin, docs | **PARTIAL** | `backend/studio` is real and curl-tested (scrypt, HMAC tokens, search, create, review, favourite, download, compatibility, rate limit). The browser optional sign-in, publish and pull were exercised end to end (signed in, published a theme, pulled 5). Still missing: an admin dashboard UI, moderation, and a payment provider. |
| 19 | QA: navigation, search, previews, import/export, config saving, API, mobile, no console errors | **TESTED** (web + API) | See `docs/TESTING.md`. |
| 20 | Requirement-by-requirement audit | **THIS FILE** | — |
| 21 | Deliverables and SHA-256 checksums | **TESTED** | Root `SHA256SUMS.txt` covers 11 archives plus the downloads checksum file, 12/12 OK. `downloads/Aurora/SHA256SUMS.txt` covers 11 files: six source ZIPs, `DEPLOY.md`, the unsigned IPA, the portable EXE, the arm64 DMG and the bundle. It is committed to git and attached to release v2.0.0 with the source ZIPs. All 12 release assets were downloaded into one folder and checked: 11/11 lines `OK`. The copy inside the bundle covers 9: six ZIPs, `DEPLOY.md`, the unsigned IPA and the portable EXE. |
| 22 | One bundle ready to deploy to Vercel | **TESTED** | `downloads/Aurora/aurora-vercel.zip`: app, `api/` functions, catalog, downloads and the unsigned IPA. Deployed live to <https://aurora-suite.vercel.app> (Vercel project `aurora-suite`). Page 200, `/api/health` version 2.0.0, `/api/catalog` 48 apps, `/api/ipsw` live from ipsw.me, IPA 200 (81,641 B) and labelled Unsigned, portable EXE 200 (84,620,685 B) and labelled Portable, `/api/sign` 503 with no signer, admin 401 without credentials and 503 with them until a signer is attached. The 11 December redeploy carries the checked paths, the narrower claim and the 300-item EXE. The 12 December bundle (`aurora-vercel.zip`, 91,578 KB, 70 entries, 0 missing) carries the new EXE and the media transfer text; it is deployed as production deployment `aurora-deploy-neon.vercel.app`, aliased to <https://aurora-suite.vercel.app>. Its live `built.json` lists the EXE at 82,807,614 B. |
| — | Compile the IPA / EXE / DMG here | **BLOCKED on this machine** | No macOS, no Xcode, no Windows packager, no signing certificate. Workflows in `.github/workflows/` produce all three on GitHub runners. |

---

## C. Free launch, counter and automatic switch (9 December 2026)

| Requirement | Status | Evidence / limit |
| --- | --- | --- |
| All features free for now | **TESTED** (local + live) | The live config returns `phase:"launch"`, `freeAccess:true`, 500-item limits, all four qualities, Smart Flash and the fast lane. The Premium nav and price are hidden; no ad is shown. |
| Live user counter | **TESTED** (live) | Vercel Blob `launch/count.json`; the live `GET /api/premium/launch` and the counter card read the same value. A browser visit increments once and sets an `HttpOnly` 30-day cookie; a repeat with the cookie returns `counted:false`. |
| One count per browser per 30 days | **TESTED** (live) | First Chrome-UA `POST /api/premium/visit` returned `counted:true` and a count in single digits; the second with the cookie returned `counted:false` and the same count. No account, IP or personal data is stored. |
| Automatic switch at exactly 100,000 | **TESTED** (logic + UI) | `launchState` returns free at 99,999 and `premiumLive:true` at 100,000 only when `paymentsReady` is true. A browser test injected the 100,000 + payment-ready config: Premium nav appeared, ads appeared, the launch strip and card disappeared, transfer dropped to 100 items and the three paid qualities locked. The live counter stayed at 4 because the test mocked the config. |
| No payment route at 100,000 | **TESTED** (logic) | The server returns `phase:"grace"`, `premiumLive:false`, `freeAccess:true`; nothing locks and the site says why. |
| iPhone 300 tools | **TESTED** (local browser) | 300 items in 10 groups, 30 per group. The static page holds all 300 as real HTML. Headless Chrome checked the 10 filters, the “wifi” search, four live calculators, the done tick, saved progress, the reset dialog and a route into Media transfer, with no runtime errors. A real iPhone was not used. |
| Search discovery | **TESTED** (local + live) | Five static guide pages plus the hub return 200 with no redirect and correct canonical URLs. `sitemap.xml` lists all six public URLs; `robots.txt` allows them and blocks `/api/`. Every page has JSON-LD. The IndexNow key is live and the latest submission returned HTTP 200 (accepted, not yet indexed). The app search finds pages, guides, the iPhone 300 list and apps by “sign”, “certificate”, “transfer”, “video”, “flash”, “battery”, “windows”, “download” and “jailbreak”. A top ranking is not guaranteed. |
| Card checkout | **BLOCKED** | `STRIPE_SECRET_KEY` is not set, so the live config has `checkout:false`. The Stripe code and licence-key route exist; a real £3 charge was not run. |
| Ads | **PARTIAL** | The labelled ad strip and AdSense hook are built and shown at the paid phase. They are off during the free launch. No AdSense account or IDs are set, so real ad revenue does not run yet; house ads are labelled “Ad”. |
| Media transfer at selected quality | **TESTED** (browser UI) | Export/Import tabs, 500 items at launch, all qualities. Photos are re-encoded; videos are copied as the original file. A real iPhone save was not run here. |
| Certificate upload and install | **PARTIAL** | The web certificate vault and the portable EXE's `zsign` + `ideviceinstaller` path are built and checked. No `.p12`, provisioning profile or iPhone was available, so a real sign and install was not run. |
| Apple ID credentials sent to the owner | **NOT IMPLEMENTED** | Refused by design. The app never asks for an Apple ID, password or 2FA code; a `.p12` is a certificate file. |

---

## Things Aurora deliberately does not do

| Not done | Why |
| --- | --- |
| Ship or use a harvested enterprise certificate | Certificate abuse. It gets revoked and breaks every app it signed. |
| Scrape App Store IPAs | Copyright infringement and a direct violation of those sites' terms. |
| Claim a jailbreak for iOS 17–27 | None exists. Saying otherwise would be a lie. |
| Claim an app can set a live wallpaper, restyle icons or fonts system-wide | iOS forbids it. Aurora exports files and Shortcuts plans instead. |
| Fake installs, fake ratings, fake AI responses | Every count and verdict in the UI comes from real state or is labelled demo. |

---

## Previous-prompt leftovers found and fixed in this round

| Issue | Fix |
| --- | --- |
| Install sheet threw a TDZ error | Timer variables declared before the sheet opens; six sheets re-tested. |
| Uploaded keys could leak in `data/tmp` on rejected uploads | `dropFiles()` on every early return; tmp verified empty. |
| Docker snippet rendered doubled backslashes | Built from an array; DOM shows 7 single line-continuations. |
| EXE download links 404 inside the package | `downloads/Aurora/` staged into `desktop/ui/downloads/Aurora`. |
| `SIGNER_TOKEN` broke the browser client | Token field in Settings, sent as `x-aurora-token`; 401 message explains it. |
| Per-certificate "Check" did nothing | Now queries the signer, matches the fingerprint and reports revoked/blocked/healthy. |
| Mobile menu did nothing: a tap closed it and stayed on the same page | The scrim was a child of `body` while the rail sits inside the `.app` stacking context, so the scrim painted above the rail. The scrim now shares the `.app` context; menu taps reach the links. Verified at 390×844 through Settings → Downloads → Overview. |
| A new page opened at the old scroll position on mobile | `A.go` resets the window scroll as well as the desktop scroller. Verified: 1200 px → 0 after a nav tap. |
| The menu was unreachable at the bottom of a long mobile page | The topbar is sticky on mobile (z-index 100, below scrim 110 and rail 120). |
| The release IPA did not match the release checksum | The live IPA was the 02:33 build and the release asset was the newer 02:53 tag build. Both unpack to identical files; the release build is now the canonical file at `downloads/Aurora/Aurora-unsigned.ipa`, so the live bundle, repo and release share SHA-256 `420dbbc4…`. |
| A saved desktop `rail-min` state shrank the mobile drawer to icons | Mobile now restores every label, uses a 272 px drawer and hides the collapse control. Verified at 390 px with `aurora.rail=min`. |
| Admin pool was local-only | Real upload/list/block against `/api/admin/certs`, with Basic auth. |
| "One tap from source to home screen" oversold an empty catalogue | Copy now describes the real flow and the feed requirement. |
| Dead state and helpers | Removed: `ephemeral`, `certId`, `clientJobId`, `iconMode`, `otaBase`, `A.ui.kv`, and others listed in the changelog. |

## B. Latest prompt — firmware library, GitHub builds, flashing

| Requirement | Status | Evidence / limit |
| --- | --- | --- |
| Push the frontend and backend to GitHub | **TESTED** | Private repo `uzairahm014/aurora-suite`, branch `main`, pushed with `gh`. The back end (`api/`, `lib/`, `backend/signer`, `backend/studio`) is in the same repo. |
| Deploy the frontend | **TESTED** | Live at <https://aurora-suite.vercel.app>. Vercel project `aurora-suite`, production deployment from `aurora-vercel.zip`. `ADMIN_USER` / `ADMIN_PASS` set; signing off until `SIGNER_URL` is set. |
| Build an IPA with GitHub Actions | **TESTED** | Run `48214000867` succeeded on `macos-15`: 81,641 B, arm64, widgets and keyboard bundled, no `_CodeSignature` (unsigned by design). Rebuilt after the downloads move. |
| Build a Windows EXE | **TESTED** (build) | Local `electron-builder` build on 12 December: `Aurora-Portable-2.0.0.exe`, 82,807,614 B, SHA-256 `bc8afaf0…`, with `zsign`, the USB tools and their DLLs, plus the free-launch UI and the 300-item iPhone guide. It carries the batch export in 400 MB parts, the Wired and Wi-Fi card, the private Wi-Fi link and the checked USB copy. The package leaves out `ui/downloads`, so the app no longer ships a copy of the archives it already sits in; inside the app those links open the live site. The build ran with `-c.win.signAndEditExecutable=false`, because this machine cannot create the symlinks inside electron-builder's signing-tool cache. The app was not run on a test phone; no certificate or iPhone was available. |
| Build a macOS DMG | **TESTED** | Run `48215290023` (from `0d80d0e`): `Aurora-2.0.0-arm64.dmg`, 100,280,756 B, Apple DMG v4. It is not notarized, so Gatekeeper warns. |
| Durable release on GitHub | **TESTED** | Release [v2.0.0](https://github.com/uzairahm014/aurora-suite/releases/tag/v2.0.0) holds the binaries: unsigned IPA 81,641 B (fresh macOS build from tag `25c5a78`, SHA-256 `420dbbc4…`), portable EXE 84,620,685 B (SHA-256 `0f44b664…`, downloaded again and re-hashed), arm64 DMG 100,280,756 B. It also holds the source ZIPs, `aurora-vercel.zip`, `DEPLOY.md` and `SHA256SUMS.txt`. The 11 December update replaced the EXE, the bundle, the source ZIPs, `SHA256SUMS.txt` and the release notes. The 12 December update replaced the EXE with 82,807,614 B (SHA-256 `bc8afaf0…`, GitHub digest `sha256:bc8afaf0…`), plus the six source ZIPs, `aurora-vercel.zip` and `SHA256SUMS.txt`. |
| IPSW tab: every iPhone up to X, every iOS build | **TESTED** | `catalog/ipsw.json`: 28 variants, 2,079 builds, 32 signed at build time. `/api/ipsw` returned 28 devices and 101 builds for iPhone X. |
| Signed and unsigned labels | **TESTED** | Every row shows Apple's live state; the newest signed build is marked. UI verified at 440 and 390 px. |
| Flash tab and older iOS | **PARTIAL** | The page, backup checks, signing check and agent IPC exist. No iPhone was connected, so no restore ran. Unsigned builds are locked. |
| Install old iOS with one click without data loss | **BLOCKED** | Only Apple-signed builds install. A downgrade erases. Aurora refuses unsigned builds and does not use SHSH2 blobs. |
| Updated deploy bundle | **TESTED** | `aurora-vercel.zip` about 0.9 MB, 51 entries, every local API/static check plus the IPSW checks. Deployed live at <https://aurora-suite.vercel.app>. |
| Source and checksums on GitHub | **TESTED** | The source is in the repo. The six source ZIPs, `DEPLOY.md` and `SHA256SUMS.txt` are also release assets. The checksum file is committed at `downloads/Aurora/SHA256SUMS.txt`. |

---

## Found and fixed this round

| Issue | Fix |
| --- | --- |
| A root Vercel deploy had no `/api` routes: the API lived outside root `api/` | Moved the handlers to `api/` with `lib/` helpers, added a root `package.json` with `type: module`, and declared the functions in `vercel.json`. One tree, no facades. |
| The deployed API was invisible to the app | Boot probes same-origin `api/health`; the rail shows **API linked**, and Settings explains `SIGNER_URL` and offers **Use this site's API**. |
| `catalog.js` read `process.cwd()`, which Vercel does not trace | Reads the JSON through `new URL(..., import.meta.url)` so the file is bundled. Verified from the staged tree. |
| Rebuilding nested the previous deploy ZIP inside the new one | The builder deletes `downloads/Aurora/aurora-vercel.zip` before staging. The bundle was 50 entries then; it is 51 now that the IPA ships. |
| AI tab forced a 26,000 px page at 390 px: a 4K canvas kept its bitmap width | `canvas{max-width:100%}` and `.wp-preview{width:100%;height:auto}`. Re-measured: 390 px, no overflow. |
| Tweak cards clipped the page at 390 px in two columns | One column below 640 px (`minmax(230px,1fr)`), with `min-width:0` on the cards. |
| Version strings disagreed: app 2.0.0, API and signer 1.4.0 | All set to 2.0.0. |
| Downloads page offered three files and told users to deploy two projects | Five source cards, the real `aurora-vercel.zip` steps, checksum link and one-command deploy text. |
| Deploy bundle shipped the repo README and a 5-script package.json | Deploy-only `deploy/README.md` + `deploy/package.json`: no scripts, nothing dead. |
| Downloads checksums were written before the bundle existed | Outer sums are written last and include `aurora-vercel.zip`; the bundled sums are verified before zipping. |
| Three product claims were false (bundled zsign, "stores no keys", `ghcr.io` image) | Text now says nothing is bundled, pool certificates stay in the data volume, and the signer is built from source. |
| API routes lived twice (root facades + `backend/api`) | One `api/` tree plus `lib/`; the back end archive ships both. |
| `aurora-complete.zip` carried a one-build-old manifest | Manifest is generated before the complete ZIP. |
| Windows said the workflow adds `zsign`; it only creates an empty folder | The EXE workflow now downloads the official zsign v1.1.3 Windows build, checks its SHA-256, bundles it, and fails the build if it is missing from the portable app. |
| The portable EXE link returned 404 on the live site | The deploy bundle now ships `Aurora-Portable-2.0.0.exe`. The live link, the Downloads card and `built.json` agree, and the bundle checksum file covers it. |
| Users had to upload a certificate before they could sign | A linked signer with a pool now signs with its own certificate. The user drops an `.ipa` and presses Sign; no certificate upload is needed. This needs `SIGNER_URL` and one pool certificate on the signer. |
| “One-tap install”, “admin refuses to start”, “120 fps”, “API can queue” | Corrected to one iOS confirmation per app, admin disabled without `ADMIN_PASS`, the real ~80 fps cap, and proxy-only wording. |
| Test data and a duplicate catalog were in the tree | Removed `backend/signer/data-test` and `backend/catalog`; the packager skips `data-*`. |
| `macos-14` resolved to an unsupported arm64 runner and cancelled the IPA job before step 1 | Workflows moved to `macos-15`; the IPA run then completed. |
| Temporary test folders were packaged into the complete ZIP (72 MB) and then into the Vercel bundle | `temp/` is ignored by the packager, the manifest and git; the bundle went back to 819 KB then and is about 0.9 MB with the IPA. |
| A downloads-page agent button was bound before the agent panel existed | Delegated to `paintAgent`; a mocked agent now renders, enables the checks and opens the restore confirmation. |
