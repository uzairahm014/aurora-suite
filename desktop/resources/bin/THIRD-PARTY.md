# Bundled USB tools (Windows EXE)

The Windows workflow installs these from the MSYS2 UCRT64 repository and copies
the binaries plus their DLLs into `resources/bin` before `electron-builder` runs:

| Tool | Purpose | Licence | Source |
| --- | --- | --- | --- |
| `idevicerestore` | Restore or update an IPSW over USB | LGPL-3.0 | https://github.com/libimobiledevice/idevicerestore |
| `ideviceinstaller` | Install a signed IPA over USB | LGPL-3.0 | https://github.com/libimobiledevice/ideviceinstaller |
| `idevice_id`, `ideviceinfo` | Device list, UDID, model, iOS version | LGPL-3.0 | https://github.com/libimobiledevice/libimobiledevice |
| `zsign` 1.1.3 | Local IPA signing with the user's own certificate | MIT | https://github.com/zhlynn/zsign |

The libimobiledevice binaries are unmodified MSYS2 builds. `zsign.exe` is the
official Windows x64 build from release v1.1.3, checked against its published
SHA-256 before it is copied. Their source, build scripts and licences are at the
links above. The library dependencies (libimobiledevice,
libirecovery, libusbmuxd, libplist, libzip, curl, OpenSSL) keep their own
licences and are copied as DLLs from the same repository.

The Apple Mobile Device USB driver is **not** bundled. Install Apple Devices or
iTunes for the phone to appear over USB.

The macOS DMG does not bundle these tools. Install them with Homebrew:

```bash
brew install libimobiledevice idevicerestore
```
