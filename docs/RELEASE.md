# Release assets

Live site: <https://aurora-suite.vercel.app>

Release: <https://github.com/uzairahm014/aurora-suite/releases/tag/v2.1.0>

Current build: **2.1.0**. The portable EXE is `Aurora-Portable-2.1.0.exe`,
82,881,442 bytes, SHA-256
`669f4a6efeccb624e9aaa816c7d8a8f86853d6f02b0f0de6309051ae529a6400`. The
Apple-silicon DMG is `Aurora-2.1.0-arm64.dmg`, 100,628,350 bytes, SHA-256
`55feffced607eb3b2dd3f769862e50541ddcad6d2b31f02e60c5bcbdebbb772a`. The live
site publishes the same sizes and hashes at
<https://aurora-suite.vercel.app/version.json>. The DMG is too large for the
deploy bundle, so it downloads from the release.

The release holds every deliverable and the checksum file:

| Asset | What it is |
| --- | --- |
| `Aurora-unsigned.ipa` | arm64 app, widgets and keyboard; sign it before install |
| `Aurora-Portable-2.1.0.exe` | Windows agent with the USB tools |
| `Aurora-2.1.0-arm64.dmg` | Apple-silicon macOS agent (release only; too large for the bundle) |
| `aurora-complete.zip` | every source file, docs and workflows |
| `aurora-ios.zip` | iOS app and build workflow |
| `aurora-windows.zip` | desktop agent and build workflows |
| `aurora-signer.zip` | Node + zsign signer |
| `aurora-backend.zip` | Vercel API, signer and Studio API |
| `aurora-tweak-source.zip` | Theos tweak source |
| `aurora-vercel.zip` | the deployable site and API bundle |
| `DEPLOY.md` | deploy and environment steps |
| `SHA256SUMS.txt` | SHA-256 for the 11 files above |

This 11-file `SHA256SUMS.txt` is committed in the repo at
`downloads/Aurora/SHA256SUMS.txt` and attached to the release. The live site
serves its own 9-file copy at
<https://aurora-suite.vercel.app/downloads/Aurora/SHA256SUMS.txt>; that copy
covers only the files in the deploy bundle. The bundle serves the unsigned IPA
and the portable EXE directly; the 100 MB DMG is release-only.

The repository is public, so every release asset downloads without a GitHub
account. Each file that appears in both places has the same bytes; the DMG is
release-only.

On 9 December 2026 all 12 assets were downloaded from the release into one
folder and checked: 11/11 lines returned `OK`. The live IPA and the release IPA
are the same file, SHA-256 `420dbbc4…`.

The `v2.0.0` tag is the original build source. The mobile-menu fix and the
checksum files are on `main`; use `main` or the attached `aurora-complete.zip`
for that source.

## Verify a download

Download the assets into one folder, then run:

```bash
sha256sum -c SHA256SUMS.txt
```

Every line must end in `OK`. A file cannot contain its own hash, so
`SHA256SUMS.txt` does not list itself.

The binaries are not code-signed. Windows SmartScreen and macOS Gatekeeper will
warn. The IPA installs only after you sign it with a certificate Apple trusts.
