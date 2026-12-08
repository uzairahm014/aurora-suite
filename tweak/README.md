# AuroraTint — tweak source

A small, real Theos tweak that tints the Home Screen dock using a preference
bundle. It is the scratchpad for privileged Aurora features, not a claim that
those features work on your phone.

## Status — read this first

| Item | State |
| --- | --- |
| Source included | Yes |
| Builds with Theos | Not verified here — Theos and the iOS SDK are not installed on the build machine |
| Installed on a device | No |
| Works on iOS 17, 18, 26 or 27 | **No.** No public jailbreak exists for these versions |
| Supported target | Rootless jailbreak, iOS 15–16.x |

Aurora ships this so the privileged path is inspectable. The Studio UI labels
every rootless item as unavailable and never reports a fake install.

## Build

```bash
export THEOS=~/theos
make clean && make package
```

The package lands in `packages/com.aurora.tint_1.0.0_iphoneos-arm64.deb`.

## Install (jailbroken device, iOS 15–16 rootless)

```bash
scp packages/*.deb root@device:/var/mobile/
ssh root@device 'dpkg -i /var/mobile/com.aurora.tint_1.0.0_iphoneos-arm64.deb && killall SpringBoard'
```

## Uninstall

```bash
ssh root@device 'dpkg -r com.aurora.tint && killall SpringBoard'
```

## What it changes

Only `SBDockView` in SpringBoard: it adds one non-interactive `UIImageView`
behind the dock icons. No files are replaced, no signatures touched.

## Preference bundle

`prefs/` builds `AuroraPrefs.bundle` with:

- `enabled` — switch, default on.
- `tintHex` — colour as `#RRGGBB`, default `#6EE7FF`.

Preferences are read from `/var/mobile/Library/Preferences/com.aurora.tint.prefs.plist`.
