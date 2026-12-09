const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const crypto = require('node:crypto');
const { Readable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { execFile, spawn } = require('node:child_process');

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

app.whenReady().then(async () => {
  if (process.argv.includes('--smoke-test')) {
    const tools = await which('idevicerestore').catch(() => false);
    const line = `SMOKE_${tools ? 'OK' : 'FAIL'} electron=${process.versions.electron} node=${process.versions.node} tools=${tools}`;
    fs.writeFileSync(path.join(app.getPath('temp'), 'aurora-smoke.log'), line + '\n');
    console.log(line);
    app.exit(tools ? 0 : 1);
    return;
  }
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

/* ─────────────── IPSW restore over USB ─────────────── */
let flashing = false;

function flashSend(event, payload) {
  try { event.sender.send('agent:flashProgress', payload); } catch (e) { /* window closed */ }
}

async function appleBuild(device, build, version, url) {
  const r = await fetch('https://api.ipsw.me/v4/device/' + encodeURIComponent(device) + '?type=ipsw', {
    headers: { accept: 'application/json', 'user-agent': 'Aurora-Desktop/2.0' },
    signal: AbortSignal.timeout(15000)
  });
  if (!r.ok) throw new Error('Could not reach the firmware index (' + r.status + '). Signing was not confirmed, so the restore stopped.');
  const data = await r.json();
  const f = (data.firmwares || []).find((x) => x.buildid === build && x.version === version);
  if (!f) throw new Error('That build is not in Apple’s index for this iPhone.');
  if (f.signed !== true) throw new Error('Apple no longer signs iOS ' + version + ' (' + build + '). The restore would fail, so Aurora stopped.');
  if (url && f.url !== url) throw new Error('The download URL does not match Apple’s published IPSW for this build.');
  return f;
}

async function sha256File(file) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function downloadAppleIpsw(url, dest, expectedSize, onProgress) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !/(^|\.)apple\.com$/i.test(u.hostname)) {
    throw new Error('Only Apple-hosted IPSW URLs are allowed.');
  }
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30 * 60 * 1000) });
  if (!res.ok) throw new Error('Apple’s download server returned ' + res.status + '.');
  const total = Number(res.headers.get('content-length') || 0) || expectedSize || 0;
  if (total > 12 * 1024 * 1024 * 1024) throw new Error('That file is larger than 12 GB; refusing to download.');
  let got = 0, last = 0;
  const counter = new Transform({
    transform(chunk, enc, cb) {
      got += chunk.length;
      const now = Date.now();
      if (now - last > 350) {
        last = now;
        onProgress(total ? Math.min(100, (got / total) * 100) : 0, got, total);
      }
      cb(null, chunk);
    }
  });
  await pipeline(Readable.fromWeb(res.body), counter, fs.createWriteStream(dest));
  onProgress(100, got, total || got);
  if (total && got !== total) throw new Error('The download ended early (' + got + ' of ' + total + ' bytes).');
}

function runStream(cmd, args, event, timeoutMs) {
  return new Promise((resolve, reject) => {
    let out = '', done = false, timer = null;
    const env = { ...process.env };
    const ca = path.join(BIN, 'ca-bundle.crt');
    if (fs.existsSync(ca)) { env.CURL_CA_BUNDLE = ca; env.SSL_CERT_FILE = ca; }
    const child = spawn(cmd, args, { windowsHide: true, env });
    const finish = (err) => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      if (err) reject(err); else resolve(out);
    };
    timer = setTimeout(() => {
      try { child.kill(); } catch (e) {}
      finish(new Error('The restore timed out. The phone may need a manual recovery-mode restore.'));
    }, timeoutMs);
    const feed = (buf) => {
      const s = buf.toString();
      out += s;
      const line = s.trim().split(/\r?\n/).filter(Boolean).slice(-1)[0];
      if (line) flashSend(event, { phase: 'Restoring', percent: 90, message: line.slice(0, 200) });
    };
    child.stdout.on('data', feed);
    child.stderr.on('data', feed);
    child.on('error', (e) => {
      finish(e.code === 'ENOENT'
        ? new Error('idevicerestore is not installed. Put it in resources/bin or PATH.')
        : e);
    });
    child.on('close', (code) => {
      if (code === 0) finish(null);
      else finish(new Error((out.trim().split(/\r?\n/).slice(-8).join('\n') || 'idevicerestore exited with code ' + code).slice(0, 1200)));
    });
  });
}

ipcMain.handle('agent:flashTools', async () => {
  let present = false;
  try { present = await which('idevicerestore'); } catch (e) { present = false; }
  let version = null;
  if (present) {
    try {
      const raw = await run(bin('idevicerestore'), ['--version'], { timeout: 6000 });
      version = (raw || '').split(/\r?\n/)[0].slice(0, 120);
    } catch (e) { version = null; }
  }
  return { ok: true, idevicerestore: present, version, bin: bin('idevicerestore') };
});

ipcMain.handle('agent:flashIpsw', async (event, opts = {}) => {
  if (flashing) return { ok: false, error: 'Another restore is already running.' };
  flashing = true;
  let tmp = null;
  try {
    if (!(await which('idevicerestore'))) {
      return { ok: false, error: 'idevicerestore is not installed. Put it in resources/bin or add it to PATH. No restore was attempted.' };
    }
    const { url, sha256, version, build, device, udid } = opts;
    const erase = opts.erase === true;
    if (!/^iPhone\d+,\d+$/.test(String(device || ''))) return { ok: false, error: 'Unknown iPhone identifier.' };
    if (!/^\d+(\.\d+){0,2}$/.test(String(version || ''))) return { ok: false, error: 'Unknown iOS version.' };
    if (!/^[0-9A-Za-z]{4,20}$/.test(String(build || ''))) return { ok: false, error: 'Unknown build number.' };
    if (!/^[0-9A-Za-z-]{8,64}$/.test(String(udid || ''))) return { ok: false, error: 'Unknown device UDID.' };
    if (sha256 && !/^[0-9a-f]{64}$/i.test(String(sha256))) return { ok: false, error: 'Invalid SHA-256.' };

    flashSend(event, { phase: 'Checking Apple signing', percent: 2, message: 'Contacting the firmware index…' });
    const f = await appleBuild(device, build, version, url);
    const expected = String(f.sha256sum || '').toLowerCase();
    if (!expected) return { ok: false, error: 'The firmware index has no SHA-256 for this build. Aurora will not restore without a hash.' };
    if (sha256 && String(sha256).toLowerCase() !== expected) return { ok: false, error: 'The page SHA-256 does not match Apple’s index. Reload the firmware list and try again.' };
    const size = Number(f.filesize || 0);

    tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'aurora-ipsw-'));
    const stat = await fsp.statfs(tmp);
    const free = Number(stat.bavail) * Number(stat.bsize);
    if (size && free < size * 1.08) {
      return { ok: false, error: 'Not enough free disk space for the IPSW. Free at least ' + Math.ceil((size * 1.08) / 1073741824) + ' GB and try again.' };
    }

    const ipsw = path.join(tmp, device + '_' + version + '_' + build + '.ipsw');
    flashSend(event, { phase: 'Downloading IPSW', percent: 4, message: '0% · ' + Math.round(size / 1048576) + ' MB' });
    await downloadAppleIpsw(f.url, ipsw, size, (pct, got) => {
      flashSend(event, {
        phase: 'Downloading IPSW',
        percent: Math.round(4 + pct * 0.76),
        message: Math.round(pct) + '% · ' + Math.round(got / 1048576) + ' MB'
      });
    });

    flashSend(event, { phase: 'Verifying SHA-256', percent: 83, message: 'Hashing the download…' });
    const actual = await sha256File(ipsw);
    if (actual !== expected) {
      return { ok: false, error: 'SHA-256 mismatch. The file is corrupt; it was deleted and nothing was restored.' };
    }

    flashSend(event, { phase: 'Restoring', percent: 88, message: erase ? 'Erase restore starting…' : 'Update restore starting…' });
    const args = ['-u', udid, '-y'];
    if (erase) args.push('-e');
    args.push(ipsw);
    const output = await runStream(bin('idevicerestore'), args, event, 45 * 60 * 1000);
    flashSend(event, { phase: 'Done', percent: 100, message: 'Restore finished.' });
    return { ok: true, output: String(output || '').slice(-4000), path: ipsw, erased: erase };
  } catch (e) {
    flashSend(event, { phase: 'Stopped', percent: 0, message: e.message });
    return { ok: false, error: e.message };
  } finally {
    flashing = false;
    if (tmp) fsp.rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
});

ipcMain.handle('agent:signIpa', async (event, opts) => {
  try {
    if (!(await which('zsign'))) {
      return { ok: false, error: 'zsign is not available. The portable build bundles it. A source run needs zsign.exe in resources/bin or on PATH.' };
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
    if (!opts.provision) return { ok: false, error: 'A .mobileprovision profile is required. The profile must include this iPhone or your team devices.' };
    await fsp.writeFile(p12, Buffer.from(opts.p12, 'base64'));
    await fsp.writeFile(prov, Buffer.from(opts.provision, 'base64'));

    const outIpa = path.join(OUT, path.basename(ipaPath).replace(/\.ipa$/i, '') + '-signed.ipa');
    await fsp.mkdir(path.dirname(outIpa), { recursive: true });
    /* zsign parses options before the positional IPA. Keep every flag first:
       some getopt builds stop at the first non-option and would drop the
       password, bundle id or icon. */
    const args = ['-k', p12, '-m', prov, '-o', outIpa];
    if (opts.password) args.push('-p', opts.password);
    if (opts.bundleId) args.push('-b', opts.bundleId);
    if (opts.displayName) args.push('-n', opts.displayName);

    if (opts.iconBase64) {
      const iconPath = path.join(tmp, 'icon.png');
      await fsp.writeFile(iconPath, Buffer.from(opts.iconBase64, 'base64'));
      args.push('-I', iconPath);
    }
    args.push(ipaPath);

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
