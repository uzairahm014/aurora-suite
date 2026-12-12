# Testing report

Machine: Windows 11, Node 26, Chromium (Freebuff browser). Build checks: 8 December
2026. Live deploy checks: 9 December 2026. No iPhone, no macOS, no jailbroken
device was available. Device-only checks are listed as not run.

## What ran

### Web app — browser automation

| Check | Result |
| --- | --- |
| Boot, 8 original routes + Studio, zero console errors | Pass |
| Studio tab sweep (9 tabs) | Pass — every tab renders, 0 errors |
| Theme apply changes state and wallpaper effect | Pass — `aurora-neon` → `cyber-grid` / `neonGrid` |
| Theme sheet opens, star rating saves | Pass |
| Wallpaper effect switch + speed slider persist | Pass — `neonGrid`, speed 1.8 |
| Live wallpaper canvas animates (404×911 backing store) | Pass |
| Tweak sheet opens with compatibility verdict | Pass |
| Font selection updates state | Pass |
| Widget canvas paints (720×340) and switches type | Pass |
| Lock and home editors paint at 390×844 | Pass |
| Save custom theme adds exactly one entry | Pass (1 → 2, no duplicate listeners) |
| Reduce-motion toggle flips once per click | Pass |
| AI generator produces a theme (palette, effect, 3 colours) | Pass |
| Theme JSON round-trip | Pass |
| ZIP writer output has a valid `PK\x03\x04` header | Pass (229 bytes for 2 files) |
| Icon PNG render | Pass (23,670 bytes at 256 px) |
| Icon pack export: 12 PNGs + theme.json + README | Pass (toast confirms) |
| Live weather from Open-Meteo | Pass — London 10 °C, Cloudy, H 10 / L 7 |
| Mobile layout at 390×844, 428×926 and landscape 926×428 | Pass — no horizontal overflow on 9 routes and 9 Studio tabs |
| Mobile menu: open, tap Settings, then Downloads, then Overview | Pass after fix — every tap changes page; the backdrop no longer covers the rail |
| Mobile long page → menu → new tab | Pass — sticky topbar keeps the menu reachable; the new page opens at scroll 0 |
| Mobile drawer with a saved `rail-min` preference | Pass after fix — 390 px, labels visible, drawer 272 px, collapse hidden |
| Live IPA hash against the release asset | Pass — both `420dbbc4…` |
| All 12 release assets downloaded and checked | Pass — 11/11 lines `OK` with `sha256sum -c SHA256SUMS.txt` |
| Studio tab sweep after entering from a scrolled mobile page | Pass — all 9 tabs switch, 0 console errors |
| Desktop layout at 1440×900 | Pass — three-column cards, no overflow |
| AI canvas at 390 px | Pass after fix — 452 px bitmap scales to 301 px, page stays 390 px |
| Wallpaper schedule sheet opens, saves a schedule | Pass — 1 entry stored |
| Tweak option slider persists to state | Pass after wiring the sheet inputs directly |
| Widget city field updates state before Load | Pass — `widget.city = 'Paris'` |
| Sound preview (WebAudio) | Pass — “Playing Pulse”, no console error |
| Automation preset adds to plan | Pass — 1 entry, toast confirms |
| Cloud sign-in against the Studio API | Pass — “Signed in as ui2 (user)” |
| Publish the current theme | Pass — “Published “Second” to the store” |
| Pull store themes | Pass — 5 themes returned |

### Vercel production — live

The bundle is deployed at <https://aurora-suite.vercel.app> (project
`aurora-suite`). These requests went to the production URL on 9 December 2026.

| Check | Result |
| --- | --- |
| Live `GET /` | 200, 6,902 B, `text/html` |
| Live `GET /api/health` | 200, `version 2.0.0`, `signing:false` |
| Live `GET /api/catalog?limit=2` | 200, 48 apps, limit honoured |
| Live `GET /api/catalog?q=delta` | 200, 1 match |
| Live `GET /api/ipsw?devices=1` | 200, 28 iPhone variants from ipsw.me |
| Live `GET /api/ipsw?device=iPhone10,3` | 200, iPhone X (Global), build 16.7.16 |
| Live `GET /api/ipsw?device=Nope` | **400**, unknown identifier refused |
| Live `POST /api/sign` | **503**, no fake signature |
| Live `GET /api/admin/certs` without credentials | **401** |
| Live `GET /api/admin/certs` with the set credentials | **503 `SIGNER_REQUIRED`**, auth passed |
| Live `GET /api/certs` | 200, empty pool + honest note |
| Live `OPTIONS /api/health` | 204 with CORS headers |
| Live `/assets/js/core.js` | 200, contains the same-origin API probe |
| Live `/downloads/Aurora/aurora-ios.zip` | 200, 19,196 B, `application/zip` |
| Live `/downloads/Aurora/aurora-windows.zip` | 200, `application/zip`, `PK` header |
| Live `/downloads/Aurora/DEPLOY.md` | 200, holds the live URL, env vars and the release link |
| Live `/downloads/Aurora/Aurora-unsigned.ipa` | 200, 81,641 B, `PK` header, byte-identical to the build, listed in `built.json` as unsigned |
| Live `/downloads/Aurora/Aurora-Portable-2.0.0.exe` | 200, 84,620,685 B, `MZ` header, listed in `built.json` as Portable; re-checked after the 11 December deploy. The 12 December build is live: 82,807,614 B, SHA-256 `bc8afaf0…`, re-downloaded from the live URL and hashed |
| Live `GET /vercel.json` | **404** — Vercel does not expose the config file; the API routes prove the functions are wired |
| Live `/api/nope` | 404 |
| Bundle hygiene | deploy-only: no `backend/`, `.env`, `node_modules`, `.freebuff`, dev scripts or nested copy; the unsigned IPA and the portable EXE are the only built files |
| App detects the API | Rail shows **API linked**; Settings shows **Aurora API · no signer** |
| Download links on the page | 10 links (6 source ZIPs, the unsigned IPA, the portable EXE, `DEPLOY.md`, `SHA256SUMS.txt`), all 200. The DMG is not in the bundle and stays on the release. |
| Outer `downloads/Aurora/SHA256SUMS.txt` | 11 files: 6 ZIPs, `DEPLOY.md`, unsigned IPA, portable EXE, arm64 DMG, `aurora-vercel.zip`; committed to git and attached to the release |
| Live mobile menu at 390 px | **Pass** — Settings → Downloads → Overview each changed the route; 0 console errors |
| Live mobile menu at the bottom of a long page | **Pass** — the topbar stays at the top, the rail opens, and the next page starts at scroll 0 |
| Live `downloads/Aurora/SHA256SUMS.txt` | 200, `text/plain`, 9 hashes for the files in the deploy bundle |
| Live `downloads/Aurora/aurora-ios.zip` / `Aurora-unsigned.ipa` | 200, 19,531 B / 81,641 B, byte sizes match the rebuilt bundle |

Local stand-in, run before the deploy:

| Check | Result |
| --- | --- |
| Proxy with `SIGNER_URL` set | `/api/health` reports `proxy:true`; `/api/certs` returns the signer pool |
| Real sign through the proxy | Fixture IPA → **501 `ZSIGN_MISSING`** from the signer, passed through unchanged |
| **Use this site's API** | Sets `signerUrl` to the site origin; rail changes to **Signer linked**; status reads `online · 2.0.0` |

### IPSW library + Flash UI — browser

| Check | Result |
| --- | --- |
| IPSW tab loads the snapshot | 28 device options, 2,079 builds, 32 signed, snapshot date shown |
| iPhone X row list | 101 builds; newest signed build marked; SHA and Apple link per row |
| Device switch to iPhone 2G | 18 builds, “Apple signs no build” shown |
| Signed-only filter | 1 table row (the empty state); no fake signed entries |
| Mobile layout | 390 px page 375 px, no sideways scroll; table fits 285 px |
| Desktop layout | 1440 px, 4 statistic tiles, 3-column cards |
| Flash tab without agent | “Desktop agent is not connected”; restore button disabled |
| Unsigned build selected | Red notice, button reads “Locked — build is unsigned” |
| Mock agent (tool + iPhone X) | “Agent connected”, idevicerestore found, UDID listed |
| Three backup checks + signed build | Restore button enables; confirmation names the phone and build |
| Confirmation cancel | No restore call is made |

### Native builds — GitHub Actions

| Check | Result |
| --- | --- |
| IPA workflow on `macos-15` | **Success**, run `48214000867`, 26 s, built from `ad21c12` (the single-folder layout) |
| IPA payload | 80 KB; `Payload/Aurora.app` plus Widgets and Keyboard `.appex`; `Mach-O 64-bit arm64` |
| IPA signing state | No `CodeSignature`, no embedded profile — unsigned as documented |
| IPA Info.plist | `com.aurora.client`, version 2.0.0, minimum iOS 16.2 |
| EXE build | **Success**, local `electron-builder` on 12 December; `Aurora-Portable-2.0.0.exe`, 82,807,614 B, SHA-256 `bc8afaf0…`, with bundled `zsign` and USB tools (56 files in `resources/bin`), the 300-item iPhone guide, the batch export and the wired/Wi-Fi delivery. `ui/downloads` is left out of the package. The app was not run on a test phone. |
| EXE headless smoke | **Passed on the new artifact** — `SMOKE_OK electron=33.4.11 node=20.18.3 tools=true share=true`, which also starts the Wi-Fi link server on 127.0.0.1 and fetches a file; exited 0, no window or process left |
| EXE with bundled USB tools | Yes: `resources/bin` has the restore/install tools and their DLLs; the workflow's `--version` check passed |
| DMG workflow | **Success**, run `48215290023`, 41 s, built from `0d80d0e`; `Aurora-2.0.0-arm64.dmg`, 100,280,756 B, Apple DMG v4 with a `koly` trailer |
| GitHub release `v2.0.0` | **Passed** — three binaries: IPA 81,641 B, EXE 84,620,685 B, DMG 100,280,756 B. The release IPA passes `unzip -t`; it is a fresh build from tag `25c5a78`, so its SHA-256 differs from the local build and its payload matches. The EXE and `SHA256SUMS.txt` were replaced on 11 December; the EXE downloaded from the release re-hashed to `0f44b664…` and its line in the checksum file agrees. The 12 December EXE was uploaded: the asset URL gives 82,807,614 B and SHA-256 `bc8afaf0…`, and GitHub reports the same digest. `SHA256SUMS.txt` on the release carries the same line. |
| Real restore on an iPhone | **Not run** — no iPhone or USB host |

### Studio API — curl

| Check | Result |
| --- | --- |
| `GET /api/health` | 200, 3 themes |
| Register first user | 201, role `admin`, token issued |
| Login correct / wrong | 200 / **401** |
| `GET /api/me` with token | 200, user + favourites |
| `GET /api/themes?q=cyber` | 1 result, "Cyber Grid" |
| Create theme with valid palette | 201 |
| Create theme with invalid palette | **400** |
| Create theme without token | **401** |
| Review | 200, rating updates |
| Favourite toggle | 200, `favorited: true` |
| Download counter | 18,420 → 18,421 |
| Compatibility: rootless on iOS 27 | `blocked` with reason |
| Compatibility: stock on iOS 27 | `works` with reason |
| Unknown route | 404 |

### Signer — curl

| Check | Result |
| --- | --- |
| `/api/health` | 200, `zsign:false` reported truthfully |
| Sign without `zsign` | **501** (not a fake success) |
| Upload cert, list, block, unblock | Pass |
| Rejected upload leaves `data/tmp` empty | Pass |
| Revocation feed marks a cert revoked | Pass (audit reproduced it) |
| SSRF guard blocks 9 private ranges | Pass |

## What did not run

| Check | Reason |
| --- | --- |
| Compile the iOS app | No macOS/Xcode on this machine |
| Install on a real iPhone | No device access |
| Compile the tweak | Theos not installed; iOS 27 has no jailbreak anyway |
| Build natively on this computer | No macOS/Xcode/Windows packager here; GitHub runners built the IPA, EXE and DMG |
| A signed IPA install | No Apple certificate and no iPhone. The IPA is unsigned by design. |
| Codesign a real IPA | `zsign` not installed; signer returns 501 by design |
| Safari/iOS keyboard runtime | Extension requires a built app on a device |

## How to repeat

```bash
node dev-server.mjs          # web app
cd backend/signer && node server.js
cd backend/studio && PORT=8790 node server.mjs
```

Then open `http://127.0.0.1:4173/#/studio`.

## Honest gaps

- The Studio UI was checked with DOM assertions and screenshots, not by a human tapping every control.
- No accessibility audit tool was run. Focus states and `prefers-reduced-motion` are implemented.
- Weather depends on Open-Meteo being reachable; the widget shows `—` if it is not.
