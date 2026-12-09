# Optional binaries

Aurora looks for these in `resources/bin` first, then on `PATH`.

| Binary | Purpose | Source |
| --- | --- | --- |
| `zsign.exe` | Local codesigning | https://github.com/zhlynn/zsign (the EXE workflow downloads v1.1.3) |
| `ideviceinstaller.exe` | USB installs | libimobiledevice for Windows |
| `idevicerestore.exe` | IPSW restore / update | https://github.com/libimobiledevice/idevicerestore |
| `idevice_id.exe` | Device list | libimobiledevice |
| `ideviceinfo.exe` | UDID, model, iOS version | libimobiledevice |

The official Windows EXE from `build-exe.yml` already bundles these tools and
their DLLs, including `zsign.exe`, so a user can sign with their own certificate
and install over USB without a server. This folder is the fallback for a local `npm start` and for the
macOS DMG. The agent also needs the Apple Mobile Device USB driver (installed
with iTunes or the Apple Devices app).

For a local build, put the binaries here or add them to PATH. The repository
itself does not commit `.exe` files. See `THIRD-PARTY.md` for licences.
