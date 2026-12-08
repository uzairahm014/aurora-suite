# Compatibility report

Last verified: 8 December 2026. Target device: iPhone 13 Pro Max, iOS 27.

## What each install method can do

| Method | Needs | Can change | Cannot change |
| --- | --- | --- | --- |
| Normal app (App Store / OTA) | A signed IPA | App UI, previews, exports, widget extension, keyboard extension, Live Activity | Wallpaper, system icons, system fonts, status bar, Control Centre, other apps |
| Shortcuts + Home Screen icons | Shortcuts app | Launcher icons, back-tap actions, personal automations, wallpaper changes | Anything outside the Shortcuts actions iOS provides |
| Configuration profile / MDM | A signing profile | Fonts and some managed settings, on supervised devices | SpringBoard, status bar, Control Centre |
| TrollStore | TrollStore compatible iOS | Permanent sideload of unsigned apps | iOS 17+ is not supported; iOS 27 is not supported |
| Rootless jailbreak | Dopamine-era iOS 15–16 | SpringBoard tweaks, status bar, Control Centre, system fonts | iOS 27 — no jailbreak exists |
| Rootful jailbreak | Legacy checkra1n/unc0ver range | Full filesystem tweaks | Modern iOS |

## Feature matrix — iOS 27

| Feature | Web app | iOS app | Privileged tweak | Verdict |
| --- | --- | --- | --- | --- |
| Theme preview and export | Yes | Yes | n/a | Works |
| Animated wallpaper preview | Yes (canvas) | Yes (SwiftUI) | n/a | Works |
| Set animated wallpaper | Export only | Export only | Not implemented | **Blocked by iOS** |
| Custom app icons | PNG + ZIP + Shortcuts steps | Same | SpringBoard hook needed | **Blocked without Shortcuts** |
| Custom system font | Preview + import | Preview | Rootless only | **Blocked without privilege** |
| Lock screen widgets | Design + export | WidgetKit extension | n/a | App widgets only — the system clock stays |
| Home screen widgets | Design + export | WidgetKit extension | n/a | Works through WidgetKit |
| Dynamic Island | Preview | Live Activity (ActivityKit) | n/a | Live Activity works everywhere it is supported. The iPhone 13 Pro Max has a notch, so it appears on the Lock Screen; the compact island shapes need iPhone 14 Pro or later |
| Status bar styling | Preview | Not possible | Rootless only | **Blocked** |
| Control Centre styling | Preview | Not possible | Rootless only | **Blocked** |
| Keyboard theme | Preview | Keyboard extension | n/a | Works after the user adds the keyboard |
| Notification sounds | Export tones | Not possible | Rootless only | **Blocked** |
| Back Tap actions | Instructions | Deep link to Settings | n/a | Works |
| Automation | Plan export | App Intents | n/a | Works through Shortcuts |

### Dynamic Island note

The iPhone 13 Pro Max has a **notch**, not a Dynamic Island. A Live Activity still
renders on its Lock Screen, but the compact/minimal Dynamic Island presentations
are only visible on iPhone 14 Pro and later. Aurora labels this instead of
pretending the notch is an island.

## Supported versions

| Surface | Minimum | Notes |
| --- | --- | --- |
| Web Studio | Any modern browser | Canvas 2D, `DecompressionStream` for IPA parsing, IndexedDB |
| iOS app | iOS 16.2 (Live Activities use `ActivityContent`) | XcodeGen project, Swift 5.9 |
| Widgets | iOS 14+ WidgetKit; Live Activity 16.1+ | Extension target included |
| Keyboard | iOS 8+ | Extension target included |
| Studio API | Node 18+ | `node:sqlite` not required; JSON store included |
| Signer | Node 18+ and `zsign` | Docker image included |

## Known limits that are not bugs

1. iOS shows one install confirmation per app. Chaining manifests does not change that.
2. Wallpaper rotation needs a Personal Automation; an app cannot change the wallpaper in the background.
3. Widgets refresh on the system timeline, not every second.
4. A keyboard extension cannot read the host app's theme unless both share an App Group — Aurora uses `group.com.aurora.client`.
5. Live Activities stop after 8 hours of inactivity, by Apple's rules.
