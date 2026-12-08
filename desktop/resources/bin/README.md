# Optional binaries

Aurora looks for these in `resources/bin` first, then on `PATH`.

| Binary | Purpose | Source |
| --- | --- | --- |
| `zsign.exe` | Local codesigning | https://github.com/zhlynn/zsign (build with CMake + OpenSSL) |
| `ideviceinstaller.exe` | USB installs | libimobiledevice for Windows |
| `idevice_id.exe` | Device list | libimobiledevice |
| `ideviceinfo.exe` | UDID, model, iOS version | libimobiledevice |

The agent also needs the Apple Mobile Device USB driver (installed with iTunes or the Apple Devices app).

Nothing here is bundled in this repository: you compile or fetch these yourself, which keeps the agent free of opaque third-party binaries.
