const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const { execFile } = require('node:child_process');

const isDev = !app.isPackaged;
const RES = isDev ? path.join(__dirname, 'resources') : path.join(process.resourcesPath, 'resources');
const BIN = path.join(RES, 'bin');
const DATA = path.join(app.getPath('userData'), 'data');
const OUT = path.join(DATA, 'signed');
const WATCH = path.join(app.getPath('home'), 'Aurora', 'certs');

for (const d of [DATA, OUT, WATCH]) fs.mkdirSync(d, { recursive: true });

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 660,
    backgroundColor: '#06070c',
    titleBarStyle: 'hiddenInset',
    title: 'Aurora',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  const entry = path.join(__dirname, 'ui', 'index.html');
  win.loadFile(fs.existsSync(entry) ? entry : path.join(__dirname, '..', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  if (isDev) win.webContents.openDevTools({ mode: 'detach' });
}

app.whenReady().then(() => {
  createWindow();
  startCertWatch();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

/* ───────────────────────── helpers ───────────────────────── */
function bin(name) {
  const exe = process.platform === 'win32' ? name + '.exe' : name;
  const local = path.join(BIN, exe);
  if (fs.existsSync(local)) return local;
  return exe; // fall back to PATH
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: opts.timeout || 120000, maxBuffer: 8 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        if (err.code === 'ENOENT') {
          const friendly = new Error(`${path.basename(cmd)} is not installed. Bundle it in resources/bin or add it to PATH.`);
          friendly.code = 'ENOENT';
          return reject(friendly);
        }
        return reject(Object.assign(new Error((stderr || stdout || err.message).trim().slice(0, 600)), { code: err.code }));
      }
      resolve((stdout || '').trim());
    });
  });
}

async function which(name) {
  try { await run(bin(name), ['--version'], { timeout: 6000 }); return true; }
  catch (e) { return e.code !== 'ENOENT'; }
}

/* ───────────────────────── IPC ───────────────────────── */
ipcMain.handle('agent:listDevices', async () => {
  try {
    const udid = await run(bin('idevice_id'), ['-l']);
    const devices = [];
    for (const id of udid.split(/\r?\n/).filter(Boolean)) {
      const info = await run(bin('ideviceinfo'), ['-u', id]).catch(() => '');
      const get = (k) => (info.match(new RegExp('^' + k + ': (.*)$', 'm')) || [])[1] || '';
      devices.push({
        udid: id,
        name: get('DeviceName') || 'iOS Device',
        model: get('ProductType'),
        iosVersion: get('ProductVersion'),
        build: get('BuildVersion'),
        battery: get('BatteryCurrentCapacity') ? get('BatteryCurrentCapacity') + '%' : null
      });
    }
    return { ok: true, devices };
  } catch (e) {
    return { ok: false, error: e.message, devices: [] };
  }
});

ipcMain.handle('agent:signIpa', async (event, opts) => {
  try {
    if (!(await which('zsign'))) {
      return { ok: false, error: 'zsign is not available. Place zsign.exe in resources/bin or add it to PATH. The build workflow leaves that folder empty.' };
    }
    const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'aurora-'));
    let ipaPath = opts.ipaPath && fs.existsSync(opts.ipaPath) ? opts.ipaPath : null;
    if (!ipaPath && opts.ipaData) {
      ipaPath = path.join(tmp, (opts.fileName || 'input').replace(/\.ipa$/i, '') + '.ipa');
      await fsp.writeFile(ipaPath, Buffer.from(opts.ipaData));
    }
    if (!ipaPath) return { ok: false, error: 'No IPA was supplied by the UI.' };

    const p12 = path.join(tmp, 'cert.p12');
    const prov = path.join(tmp, 'profile.mobileprovision');
    if (!opts.p12) return { ok: false, error: 'No certificate supplied.' };
    await fsp.writeFile(p12, Buffer.from(opts.p12, 'base64'));
    if (opts.provision) await fsp.writeFile(prov, Buffer.from(opts.provision, 'base64'));

    const outIpa = path.join(OUT, path.basename(ipaPath).replace(/\.ipa$/i, '') + '-signed.ipa');
    await fsp.mkdir(path.dirname(outIpa), { recursive: true });
    const args = ['-k', p12, '-m', prov, '-o', outIpa, ipaPath];
    if (opts.password) args.push('-p', opts.password);
    if (opts.bundleId) args.push('-b', opts.bundleId);
    if (opts.displayName) args.push('-n', opts.displayName);

    if (opts.iconBase64) {
      const iconPath = path.join(tmp, 'icon.png');
      await fsp.writeFile(iconPath, Buffer.from(opts.iconBase64, 'base64'));
      args.push('-I', iconPath);
    }

    await run(bin('zsign'), args, { timeout: 8 * 60 * 1000 });
    return { ok: true, path: outIpa, manifestUrl: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('agent:installIpa', async (event, opts) => {
  try {
    const ipa = typeof opts === 'string' ? opts : opts && opts.path;
    if (!ipa || !fs.existsSync(ipa)) return { ok: false, error: 'Signed IPA not found on disk.' };
    const out = await run(bin('ideviceinstaller'), ['-i', ipa], { timeout: 5 * 60 * 1000 });
    return { ok: true, output: out };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('agent:pickIpa', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'iOS App', extensions: ['ipa'] }] });
  return r.canceled ? [] : r.filePaths;
});

ipcMain.handle('agent:pickFolder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.handle('agent:certWatchDir', async () => WATCH);
ipcMain.handle('agent:openExternal', async (event, url) => { await shell.openExternal(url); return true; });

/* ───────────────────────── cert watcher ───────────────────────── */
function startCertWatch() {
  let seen = new Set();
  const scan = async () => {
    const files = await fsp.readdir(WATCH).catch(() => []);
    const p12 = files.filter((f) => /\.p12$/i.test(f));
    for (const f of p12) {
      if (seen.has(f)) continue;
      seen.add(f);
      const base = f.replace(/\.p12$/i, '');
      const prov = files.find((x) => /\.mobileprovision$/i.test(x) && x.includes(base)) ||
                   files.find((x) => /\.mobileprovision$/i.test(x));
      if (win) win.webContents.send('agent:cert', { file: f, provision: prov || null, dir: WATCH, at: Date.now() });
    }
  };
  scan();
  const timer = setInterval(scan, 20000);
  timer.unref?.();
}
