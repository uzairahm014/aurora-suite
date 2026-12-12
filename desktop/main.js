const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const crypto = require('node:crypto');
const { Readable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { execFile, spawn } = require('node:child_process');
const http = require('node:http');
const https = require('node:https');

const isDev = !app.isPackaged;
const RES = isDev ? path.join(__dirname, 'resources') : path.join(process.resourcesPath, 'resources');
const BIN = path.join(RES, 'bin');
const DATA = path.join(app.getPath('userData'), 'data');
const OUT = path.join(DATA, 'signed');
const WATCH = path.join(app.getPath('home'), 'Aurora', 'certs');

for (const d of [DATA, OUT, WATCH]) fs.mkdirSync(d, { recursive: true });

let win = null;

/* First run shows the welcome screen once. */
const WELCOME_FLAG = path.join(app.getPath('userData'), 'welcome-seen.json');

/* The portable build runs from a temp folder, so hash the file the user downloaded. */
function runningExe() {
  return process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
}

function hashFile(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const s = fs.createReadStream(file);
    s.on('error', reject);
    s.on('data', (c) => h.update(c));
    s.on('end', () => resolve(h.digest('hex')));
  });
}

async function selfInfo() {
  const file = runningExe();
  const stat = await fsp.stat(file);
  return { file, name: path.basename(file), size: stat.size, sha256: await hashFile(file) };
}

function getJson(url, ms = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'user-agent': 'Aurora/' + app.getVersion(), accept: 'application/json' } }, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; });
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
    });
    req.setTimeout(ms, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

ipcMain.handle('agent:selfHash', () => selfInfo());

ipcMain.handle('agent:checkBuild', async () => {
  const self = await selfInfo();
  try {
    const v = await getJson('https://aurora-suite.vercel.app/version.json');
    const files = (v.files || []).filter((f) => f && f.sha256);
    const hit = files.find((f) => f.sha256 === self.sha256) || files.find((f) => f.file === self.name);
    return {
      ok: !!(hit && hit.sha256 === self.sha256),
      self,
      official: hit ? { file: hit.file, sha256: hit.sha256, size: hit.size } : null,
      version: v.version || ''
    };
  } catch (e) {
    return { ok: false, self, official: null, error: 'Could not read version.json: ' + e.message };
  }
});

function createWindow(opts = {}) {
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
  const target = fs.existsSync(entry) ? entry : path.join(__dirname, '..', 'index.html');
  win.loadFile(target, opts.welcome ? { query: { welcome: '1' } } : undefined);
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  if (isDev) win.webContents.openDevTools({ mode: 'detach' });
}

app.whenReady().then(async () => {
  if (process.argv.includes('--smoke-test')) {
    const tools = await which('idevicerestore').catch(() => false);
    let share = false;
    try {
      const s = await startShare([{ name: 'smoke.txt', data: Buffer.from('aurora') }], { label: 'smoke', bind: '127.0.0.1' });
      const one = await fetch(s.url + 'smoke.txt').then((r) => r.text());
      const list = await fetch(s.url).then((r) => r.text());
      share = one === 'aurora' && /smoke\.txt/.test(list);
      await stopShare();
    } catch (e) { share = false; }
    const ok = tools && share;
    const line = `SMOKE_${ok ? 'OK' : 'FAIL'} electron=${process.versions.electron} node=${process.versions.node} tools=${tools} share=${share}`;
    fs.writeFileSync(path.join(app.getPath('temp'), 'aurora-smoke.log'), line + '\n');
    console.log(line);
    app.exit(ok ? 0 : 1);
    return;
  }
  const welcome = !fs.existsSync(WELCOME_FLAG) && !process.argv.includes('--no-welcome');
  createWindow({ welcome });
  if (welcome) {
    try { fs.writeFileSync(WELCOME_FLAG, new Date().toISOString() + '\n'); } catch (e) { /* first run is best effort */ }
  }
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

/* ─────────────── media: Wi-Fi link + USB copy ─────────────── */
let shareSrv = null;

function lanAddress() {
  const nets = os.networkInterfaces();
  for (const key of Object.keys(nets)) {
    for (const n of nets[key] || []) {
      if (n.family === 'IPv4' && !n.internal) return n.address;
    }
  }
  return '127.0.0.1';
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const totalMB = (list) => (list.reduce((n, f) => n + f.size, 0) / 1048576).toFixed(1);

async function stopShare() {
  const s = shareSrv;
  shareSrv = null;
  if (!s) return { ok: true };
  clearTimeout(s.timer);
  await new Promise((resolve) => s.srv.close(() => resolve()));
  fsp.rm(s.dir, { recursive: true, force: true }).catch(() => {});
  return { ok: true };
}

/* Serves the exported ZIP files to the iPhone on the same network. The path
   holds a random token, and the server stops after one hour. Nothing is
   uploaded: the files stay on this computer. */
async function startShare(files, meta = {}) {
  await stopShare();
  const token = crypto.randomBytes(9).toString('hex');
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'aurora-share-'));
  const names = [];
  let bytes = 0;
  for (const f of files) {
    const clean = path.basename(String(f.name || 'file')).replace(/[^\w.\-() ]+/g, '_').slice(0, 120) || 'file';
    const buf = Buffer.from(f.data);
    await fsp.writeFile(path.join(dir, clean), buf);
    names.push({ name: clean, size: buf.length });
    bytes += buf.length;
  }
  const server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://aurora.local');
      if (!url.pathname.startsWith('/' + token)) { res.writeHead(404); res.end('Not found'); return; }
      const rel = decodeURIComponent(url.pathname.slice(token.length + 2));
      if (!rel) {
        const rows = names.map((n) => `<li><a href="/${token}/${encodeURIComponent(n.name)}">${escapeHtml(n.name)}</a><span>${(n.size / 1048576).toFixed(1)} MB</span></li>`).join('');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aurora export</title><style>body{font:16px/1.5 -apple-system,system-ui,sans-serif;margin:24px;background:#0b0c12;color:#e9ecf5}h1{font-size:20px}ul{list-style:none;padding:0}li{padding:12px 0;border-bottom:1px solid #242838;display:flex;justify-content:space-between;gap:12px}a{color:#6ee7ff;text-decoration:none}p{color:#a6adc2;font-size:14px}</style><h1>Aurora export</h1><p>${escapeHtml(meta.label || '')} · ${totalMB(names)} MB · tap a file to download</p><ul>${rows}</ul><p>Safari saves the file in Files → Downloads. Tap a ZIP to unzip, tap Select, then Share → Save Images/Videos.</p></html>`);
        return;
      }
      const file = names.find((n) => n.name === rel);
      if (!file) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, {
        'content-type': 'application/octet-stream',
        'content-length': file.size,
        'content-disposition': `attachment; filename="${file.name.replace(/"/g, '')}"`,
        'cache-control': 'no-store'
      });
      fs.createReadStream(path.join(dir, file.name)).pipe(res);
    } catch (e) {
      try { res.writeHead(500); res.end('Error'); } catch (err) { /* socket closed */ }
    }
  });
  const host = meta.bind && meta.bind !== '0.0.0.0' ? meta.bind : lanAddress();
  const port = await new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, meta.bind || '0.0.0.0', () => resolve(server.address().port));
  });
  const timer = setTimeout(() => { stopShare(); }, 60 * 60 * 1000);
  timer.unref?.();
  shareSrv = { srv: server, dir, token, timer };
  return { ok: true, url: `http://${host}:${port}/${token}/`, port, files: names, bytes };
}

ipcMain.handle('agent:shareMedia', async (event, opts = {}) => {
  try {
    const files = Array.isArray(opts.files) ? opts.files : [];
    if (!files.length) return { ok: false, error: 'Nothing to share yet. Export a batch first.' };
    const total = files.reduce((n, f) => n + (f && f.data ? f.data.byteLength || f.data.length || 0 : 0), 0);
    if (total > 1024 * 1024 * 1024) return { ok: false, error: 'The Wi-Fi link sends up to 1 GB at a time. Export fewer items, or use Save to folder.' };
    return await startShare(files, { label: opts.label || '' });
  } catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('agent:shareStop', async () => stopShare());

ipcMain.handle('agent:mediaUsb', async (event, opts = {}) => {
  try {
    if (process.platform !== 'win32') {
      return { ok: false, error: 'USB copy is built for Windows. On a Mac, open Image Capture: it copies the originals over the cable.' };
    }
    const dest = typeof opts === 'string' ? opts : opts.dest;
    if (!dest || !fs.existsSync(dest)) return { ok: false, error: 'Choose a folder on this PC first.' };
    const script = path.join(RES, 'media-usb.ps1');
    if (!fs.existsSync(script)) return { ok: false, error: 'The USB copy script is missing from this build.' };
    const raw = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-Dest', dest], { timeout: 45 * 60 * 1000 });
    const line = String(raw).split(/\r?\n/).filter(Boolean).reverse().find((l) => l.trim().startsWith('{'));
    if (!line) return { ok: false, error: String(raw).slice(0, 400) || 'The USB copy returned no result.' };
    const r = JSON.parse(line);
    // A copy is only done when the script checked every file. Never pass a partial copy as finished.
    if (r && r.ok === true && r.verified !== true) {
      return { ...r, ok: false, verified: false, error: 'The copy stopped before Aurora could check every file, so it is not finished. Run it again; the files already copied stay in ' + (r.dest || dest) };
    }
    return r;
  } catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('agent:pickIpa', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'iOS App', extensions: ['ipa'] }] });
  return r.canceled ? [] : r.filePaths;
});

ipcMain.handle('agent:pickFolder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.handle('agent:openPath', async (event, target) => {
  try {
    if (!target || !fs.existsSync(target)) return { ok: false, error: 'That folder is gone. Run the copy again to make a new one.' };
    const err = await shell.openPath(target);
    if (err) return { ok: false, error: err };
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message }; }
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
