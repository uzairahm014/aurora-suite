import express from 'express';
import multer from 'multer';
import cors from 'cors';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import AdmZip from 'adm-zip';
import dns from 'node:dns/promises';
import net from 'node:net';
import { signIpa, hasZsign, zsignPath } from './lib/sign.js';
import { buildManifest } from './lib/manifest.js';
import { parseProfile } from './lib/profile.js';
import { fetchPublic } from './lib/net-guard.js';

const PORT = Number(process.env.PORT || 8787);
const DATA = process.env.DATA_DIR || path.resolve('./data');
const PUBLIC = (process.env.PUBLIC_BASE_URL || `http://127.0.0.1:${PORT}`).replace(/\/+$/, '');
const VERSION = '2.0.0';
const MAX_IPA = 800 * 1024 * 1024;

for (const d of ['tmp', 'jobs', 'certs', 'icons']) fs.mkdirSync(path.join(DATA, d), { recursive: true });

const app = express();
app.disable('x-powered-by');
app.use(cors());
/* Accept both /sign and /api/sign so the frontend can point at Vercel or directly here. */
app.use((req, res, next) => {
  if (req.url.startsWith('/api/')) req.url = req.url.slice(4);
  next();
});
app.use((req, res, next) => {
  res.setHeader('x-aurora-signer', VERSION);
  if (req.path === '/health') return next();
  const token = process.env.SIGNER_TOKEN;
  if (token && req.headers['x-aurora-token'] !== token) {
    return res.status(401).json({ error: 'Invalid signer token' });
  }
  next();
});

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(DATA, 'tmp'),
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + '-' + file.fieldname + path.extname(file.originalname || '').slice(0, 12))
  }),
  limits: { fileSize: MAX_IPA, files: 6 }
});

app.use(express.json({ limit: '512kb' }));

/* ───────────────────────── job store ───────────────────────── */
const jobs = new Map();
const JOBS_FILE = path.join(DATA, 'jobs.json');
let saveTimer = null;

/* A small priority queue. Premium clients send priority=1; when the signer is
   busy their job goes before standard jobs that are already waiting. */
const pendingJobs = [];
let activeJobs = 0;
const MAX_ACTIVE = Math.max(1, Number(process.env.SIGN_CONCURRENCY || 1) || 1);

function enqueue(job, files, secret, priority) {
  pendingJobs.push({ job, files, secret, priority: priority ? 1 : 0, at: Date.now() });
  pendingJobs.sort((a, b) => b.priority - a.priority || a.at - b.at);
  update(job, {
    stage: priority ? 'Queued — priority lane' : 'Queued',
    queuePosition: pendingJobs.length + activeJobs
  });
  pumpQueue();
}

function pumpQueue() {
  while (activeJobs < MAX_ACTIVE && pendingJobs.length) {
    const next = pendingJobs.shift();
    activeJobs++;
    update(next.job, { stage: 'Starting', queuePosition: 0 });
    Promise.resolve()
      .then(() => processJob(next.job, next.files, next.secret))
      .catch((e) => update(next.job, { status: 'failed', stage: 'Failed', error: e.message }))
      .finally(() => {
        activeJobs--;
        for (let i = 0; i < pendingJobs.length; i++) update(pendingJobs[i].job, { queuePosition: i + 1 + activeJobs });
        pumpQueue();
      });
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const arr = Array.from(jobs.values()).slice(0, 300);
    await fsp.writeFile(JOBS_FILE, JSON.stringify(arr)).catch(() => {});
  }, 400);
}

try {
  if (fs.existsSync(JOBS_FILE)) {
    for (const j of JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'))) jobs.set(j.id, j);
  }
} catch (e) { console.warn('Could not read job store:', e.message); }

function publicJob(j) {
  return {
    id: j.id,
    status: j.status,
    progress: j.progress,
    stage: j.stage,
    name: j.name,
    bundleId: j.bundleId,
    version: j.version,
    size: j.size,
    certLabel: j.certLabel,
    priority: j.priority || 0,
    queuePosition: j.queuePosition || 0,
    installUrl: j.installUrl,
    downloadUrl: j.downloadUrl,
    iconUrl: j.iconUrl,
    error: j.error || null,
    createdAt: j.createdAt,
    updatedAt: j.updatedAt
  };
}

function update(job, patch) {
  Object.assign(job, patch, { updatedAt: Date.now() });
  scheduleSave();
}

/* Never leave uploaded key material behind on a rejected request. */
function dropFiles(files) {
  for (const arr of Object.values(files || {})) {
    for (const f of arr || []) {
      if (f && f.path) fsp.rm(f.path, { force: true }).catch(() => {});
    }
  }
}

/* ───────────────────────── cert pool ───────────────────────── */
const CERTS = path.join(DATA, 'certs');

/* Revocation feed: a JSON array of SHA-256 fingerprints (first 32 hex chars) that
   are no longer trusted. Apple has no public per-certificate API, so this is the
   integration point for your own list / your provider's feed. */
let revCache = { at: 0, list: [] };
async function revokedFingerprints() {
  const url = process.env.REVOCATION_FEED_URL;
  if (!url) return [];
  if (Date.now() - revCache.at < 10 * 60 * 1000) return revCache.list;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: 'follow' });
    if (!r.ok) throw new Error('feed returned ' + r.status);
    const j = await r.json();
    const arr = Array.isArray(j) ? j : j.revoked || j.fingerprints || j.certs || [];
    revCache = {
      at: Date.now(),
      list: arr.map((x) => String(typeof x === 'object' ? x.fingerprint || x.sha256 || '' : x).toLowerCase()).filter(Boolean)
    };
  } catch (e) {
    console.warn('Revocation feed unavailable:', e.message);
    revCache = { at: Date.now() - 9 * 60 * 1000, list: revCache.list }; // keep last known, retry in a minute
  }
  return revCache.list;
}

async function readPool() {
  const out = [];
  for (const f of await fsp.readdir(CERTS).catch(() => [])) {
    if (!f.endsWith('.json')) continue;
    try { out.push(JSON.parse(await fsp.readFile(path.join(CERTS, f), 'utf8'))); } catch (e) {}
  }
  const revoked = await revokedFingerprints();
  for (const c of out) {
    if (c.fingerprint) c.revoked = revoked.indexOf(String(c.fingerprint).toLowerCase()) > -1;
  }
  return out;
}

function isUsable(c) {
  if (c.blocked) return false;
  if (c.revoked) return false;
  if (c.notAfter && new Date(c.notAfter).getTime() < Date.now()) return false;
  return true;
}

function pickCert(pool) {
  return pool
    .filter(isUsable)
    .sort((a, b) => {
      const ea = a.notAfter ? new Date(a.notAfter).getTime() : 0;
      const eb = b.notAfter ? new Date(b.notAfter).getTime() : 0;
      return eb - ea || (b.addedAt || 0) - (a.addedAt || 0);
    })[0] || null;
}

async function storeCert({ p12Path, provPath, label, uploader }) {
  const provBuf = await fsp.readFile(provPath);
  const meta = parseProfile(provBuf);
  const id = crypto.randomBytes(8).toString('hex');
  const dir = path.join(CERTS, id);
  await fsp.mkdir(dir, { recursive: true });
  await fsp.copyFile(p12Path, path.join(dir, 'cert.p12'));
  await fsp.copyFile(provPath, path.join(dir, 'profile.mobileprovision'));
  const p12Buf = await fsp.readFile(p12Path);
  const record = {
    id,
    label: label || meta.name,
    teamId: meta.teamId,
    appId: meta.appId,
    notAfter: meta.expiresAt,
    devices: meta.devices,
    enterprise: meta.enterprise,
    addedAt: Date.now(),
    fingerprint: crypto.createHash('sha256').update(p12Buf).digest('hex').slice(0, 32),
    uploader: uploader || 'admin',
    blocked: false,
    revoked: false,
    hasKey: true
  };
  await fsp.writeFile(path.join(dir, 'meta.json'), JSON.stringify(record, null, 2));
  await fsp.writeFile(path.join(CERTS, id + '.json'), JSON.stringify(record, null, 2));
  return record;
}

/* ───────────────────────── pipeline ───────────────────────── */
async function processJob(job, files, secret) {
  const work = path.join(DATA, 'tmp', job.id);
  const outIpa = path.join(DATA, 'jobs', job.id + '.ipa');
  try {
    update(job, { status: 'processing', progress: 4, stage: 'Validating certificate' });

    let p12Path = files.p12?.[0]?.path;
    let provPath = files.provision?.[0]?.path;
    let password = secret || '';
    let certLabel = 'uploaded certificate';

    if (!p12Path || !provPath) {
      const pool = await readPool();
      const chosen = pickCert(pool);
      if (!chosen) throw new Error('No usable certificate. Upload a .p12 and .mobileprovision, or add one to the signer pool.');
      p12Path = path.join(CERTS, chosen.id, 'cert.p12');
      provPath = path.join(CERTS, chosen.id, 'profile.mobileprovision');
      password = process.env['CERT_PASS_' + chosen.id] || '';
      certLabel = chosen.label;
      update(job, { certLabel, stage: 'Using pool certificate: ' + chosen.label });
    } else {
      const meta = parseProfile(await fsp.readFile(provPath));
      if (meta.expiresAt && new Date(meta.expiresAt).getTime() < Date.now()) {
        throw new Error('Provisioning profile expired on ' + new Date(meta.expiresAt).toDateString());
      }
      certLabel = meta.name;
      update(job, { certLabel });
    }

    const result = await signIpa({
      ipaPath: job.ipaPath,
      p12Path,
      provPath,
      password,
      bundleId: job.bundleIdOverride || undefined,
      displayName: job.displayName || undefined,
      iconPath: files.icon?.[0]?.path,
      outIpa,
      workDir: work,
      onStage: (stage, pct) => update(job, { stage, progress: pct })
    });

    if (files.icon?.[0]?.path) {
      await fsp.copyFile(files.icon[0].path, path.join(DATA, 'icons', job.id + '.png')).catch(() => {});
    }

    update(job, {
      status: 'done', progress: 100, stage: 'Ready to install',
      name: result.title, bundleId: result.bundleId, version: result.version,
      size: result.size, installUrl: `${PUBLIC}/manifest/${job.id}.plist`,
      downloadUrl: `${PUBLIC}/download/${job.id}`, iconUrl: `${PUBLIC}/icon/${job.id}.png`,
      error: null
    });
  } catch (e) {
    update(job, { status: 'failed', stage: 'Failed', error: e.message, progress: 0 });
  } finally {
    await fsp.rm(work, { recursive: true, force: true }).catch(() => {});
    for (const arr of Object.values(files)) for (const f of arr || []) if (f.path && f.path.startsWith(path.join(DATA, 'tmp'))) fsp.rm(f.path, { force: true }).catch(() => {});
  }
}

function newJob(fields) {
  const id = crypto.randomBytes(9).toString('hex');
  const job = {
    id,
    status: 'queued',
    progress: 0,
    stage: 'Queued',
    name: fields.displayName || 'IPA',
    bundleId: '',
    version: '',
    size: 0,
    certLabel: '',
    displayName: fields.displayName || '',
    bundleIdOverride: fields.bundleId || '',
    priority: fields.priority === '1' || fields.priority === true ? 1 : 0,
    queuePosition: 0,
    ipaPath: fields.ipaPath,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  jobs.set(id, job);
  scheduleSave();
  return job;
}

/* ───────────────────────── routes ───────────────────────── */
app.get('/health', async (req, res) => {
  const pool = await readPool();
  res.json({
    ok: true,
    version: VERSION,
    zsign: await hasZsign(),
    zsignPath: zsignPath(),
    pool: pool.length,
    usable: pool.filter(isUsable).length,
    revoked: pool.filter((c) => c.revoked).length,
    revocationFeed: !!process.env.REVOCATION_FEED_URL,
    publicBaseUrl: PUBLIC,
    signed: Array.from(jobs.values()).filter((j) => j.status === 'done').length,
    queue: { waiting: pendingJobs.length, active: activeJobs, maxActive: MAX_ACTIVE }
  });
});

app.post('/sign', upload.fields([
  { name: 'ipa', maxCount: 1 },
  { name: 'p12', maxCount: 1 },
  { name: 'provision', maxCount: 1 },
  { name: 'icon', maxCount: 1 }
]), async (req, res) => {
  const ipa = req.files?.ipa?.[0];
  if (!ipa) { dropFiles(req.files); return res.status(400).json({ error: 'ipa file is required' }); }
  if (!/\.ipa$/i.test(ipa.originalname || '') && req.body.format !== 'ipa') {
    dropFiles(req.files);
    return res.status(400).json({ error: 'Only .ipa files are supported' });
  }
  if (!(await hasZsign())) {
    dropFiles(req.files);
    return res.status(501).json({
      error: 'zsign is not available in this container. Use the provided Dockerfile to build the signer image.',
      code: 'ZSIGN_MISSING'
    });
  }
  // The password is passed by reference only — it is never written to the job store.
  const secret = req.body.password || '';
  const job = newJob({ ...req.body, ipaPath: ipa.path });
  res.status(202).json({ jobId: job.id, status: job.status, priority: !!job.priority });
  enqueue(job, req.files, secret, job.priority);
});

app.post('/sign-url', upload.fields([
  { name: 'p12', maxCount: 1 },
  { name: 'provision', maxCount: 1 },
  { name: 'icon', maxCount: 1 }
]), async (req, res) => {
  const url = req.body.url;
  if (!/^https?:\/\//.test(url || '')) { dropFiles(req.files); return res.status(400).json({ error: 'A valid https url is required' }); }
  if (!(await hasZsign())) { dropFiles(req.files); return res.status(501).json({ error: 'zsign is not available', code: 'ZSIGN_MISSING' }); }

  const tmp = path.join(DATA, 'tmp', crypto.randomUUID() + '.ipa');
  try {
    const r = await fetchPublic(url);
    if (!r.ok) throw new Error('Source returned ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_IPA) throw new Error('IPA is larger than the 800 MB limit');
    await fsp.writeFile(tmp, buf);
  } catch (e) {
    dropFiles(req.files);
    return res.status(502).json({ error: 'Could not fetch IPA: ' + e.message });
  }
  const secret = req.body.password || '';
  const job = newJob({ ...req.body, ipaPath: tmp, displayName: req.body.displayName || req.body.name || '' });
  res.status(202).json({ jobId: job.id, status: job.status, priority: !!job.priority });
  enqueue(job, req.files, secret, job.priority);
});

app.get('/jobs/:id', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: 'Unknown job' });
  res.json(publicJob(job));
});

app.get('/manifest/:id', (req, res, next) => {
  const id = req.params.id.replace(/\.plist$/, '');
  const job = jobs.get(id);
  if (!job) return res.status(404).send('Unknown job');
  if (job.status !== 'done') return res.status(409).send('Job not finished');
  res.setHeader('content-type', 'application/xml; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.send(buildManifest({
    baseUrl: PUBLIC, id: job.id, bundleId: job.bundleId, version: job.version,
    title: job.name, iconUrl: job.iconUrl
  }));
});

app.get('/download/:id', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job || job.status !== 'done') return res.status(404).send('Not found');
  const file = path.join(DATA, 'jobs', job.id + '.ipa');
  if (!fs.existsSync(file)) return res.status(410).send('Expired');
  res.setHeader('content-type', 'application/octet-stream');
  res.setHeader('content-disposition', `attachment; filename="${(job.name || 'build').replace(/[^\w.-]+/g, '-')}.ipa"`);
  res.sendFile(file);
});

app.get('/icon/:id', async (req, res) => {
  const id = req.params.id.replace(/\.png$/, '');
  const cached = path.join(DATA, 'icons', id + '.png');
  if (fs.existsSync(cached)) return res.sendFile(cached);
  const job = jobs.get(id);
  if (!job) return res.status(404).end();
  const ipa = path.join(DATA, 'jobs', id + '.ipa');
  try {
    const zip = new AdmZip(ipa);
    const pngs = zip.getEntries()
      .filter((e) => /\.png$/i.test(e.entryName) && /icon|itunesartwork/i.test(e.entryName))
      .sort((a, b) => b.header.size - a.header.size);
    if (pngs[0]) {
      const buf = pngs[0].getData();
      await fsp.writeFile(cached, buf);
      res.setHeader('content-type', 'image/png');
      return res.send(buf);
    }
  } catch (e) { /* fall through */ }
  res.status(404).end();
});

app.get('/certs', async (req, res) => {
  const pool = await readPool();
  res.json({
    revocationFeed: !!process.env.REVOCATION_FEED_URL,
    certs: pool.map((c) => ({
      id: c.id, label: c.label, teamId: c.teamId, expiresAt: c.notAfter,
      revoked: c.revoked, blocked: c.blocked, usable: isUsable(c),
      addedAt: c.addedAt, fingerprint: c.fingerprint, uploader: c.uploader
    }))
  });
});

app.post('/certs', upload.fields([{ name: 'p12', maxCount: 1 }, { name: 'provision', maxCount: 1 }]), async (req, res) => {
  if (!certUploadAllowed(req)) {
    res.setHeader('www-authenticate', 'Basic realm="Aurora Signer Admin"');
    return res.status(401).json({
      error: 'Certificate pool uploads require admin credentials. Set ALLOW_PUBLIC_CERT_UPLOAD=1 only on a trusted, private network.',
      code: 'CERT_UPLOAD_LOCKED'
    });
  }
  try {
    const p12 = req.files?.p12?.[0];
    const prov = req.files?.provision?.[0];
    if (!p12 || !prov) { dropFiles(req.files); return res.status(400).json({ error: 'p12 and provision are required' }); }
    const rec = await storeCert({ p12Path: p12.path, provPath: prov.path, label: req.body.label, uploader: req.body.uploader || 'user' });
    for (const f of [p12, prov]) fsp.rm(f.path, { force: true }).catch(() => {});
    res.status(201).json({ cert: rec });
  } catch (e) {
    dropFiles(req.files);
    res.status(400).json({ error: e.message });
  }
});

function adminCreds() {
  const user = process.env.ADMIN_USER || 'admin1234';
  const pass = process.env.ADMIN_PASS || (process.env.NODE_ENV === 'production' ? null : '1234');
  return { user, pass };
}

function isAdmin(req) {
  const { user, pass } = adminCreds();
  if (!pass) return false;
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const [u, p] = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':');
  return u === user && p === pass;
}

function certUploadAllowed(req) {
  if (process.env.ALLOW_PUBLIC_CERT_UPLOAD === '1') return true;
  const token = process.env.SIGNER_TOKEN;
  if (token && req.headers['x-aurora-token'] === token) return true;
  return isAdmin(req);
}

function adminAuth(req, res, next) {
  const { pass } = adminCreds();
  if (!pass) {
    return res.status(503).json({
      error: 'Admin is disabled: set ADMIN_USER and ADMIN_PASS in the environment.',
      code: 'ADMIN_NOT_CONFIGURED'
    });
  }
  if (isAdmin(req)) return next();
  res.setHeader('www-authenticate', 'Basic realm="Aurora Signer Admin"');
  res.status(401).json({ error: 'Admin credentials required' });
}

app.post('/admin/certs', adminAuth, upload.fields([{ name: 'p12', maxCount: 1 }, { name: 'provision', maxCount: 1 }]), async (req, res) => {
  try {
    const p12 = req.files?.p12?.[0];
    const prov = req.files?.provision?.[0];
    if (!p12 || !prov) { dropFiles(req.files); return res.status(400).json({ error: 'p12 and provision are required' }); }
    const rec = await storeCert({ p12Path: p12.path, provPath: prov.path, label: req.body.label, uploader: 'admin' });
    for (const f of [p12, prov]) fsp.rm(f.path, { force: true }).catch(() => {});
    res.status(201).json({ cert: rec });
  } catch (e) {
    dropFiles(req.files);
    res.status(400).json({ error: e.message });
  }
});

app.post('/admin/certs/:id/block', adminAuth, async (req, res) => {
  const file = path.join(CERTS, req.params.id + '.json');
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'Unknown certificate' });
  const rec = JSON.parse(fs.readFileSync(file, 'utf8'));
  rec.blocked = req.body.blocked !== false;
  fs.writeFileSync(file, JSON.stringify(rec, null, 2));
  res.json({ cert: rec });
});

app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File exceeds the 800 MB limit' });
  res.status(500).json({ error: err?.message || 'Server error' });
});

/* ───────────────────────── retention ───────────────────────── */
setInterval(async () => {
  const cutoff = Date.now() - 24 * 3600 * 1000;
  for (const [id, j] of jobs) {
    if (j.createdAt < cutoff) {
      jobs.delete(id);
      fsp.rm(path.join(DATA, 'jobs', id + '.ipa'), { force: true }).catch(() => {});
      fsp.rm(path.join(DATA, 'icons', id + '.png'), { force: true }).catch(() => {});
    }
  }
  scheduleSave();
  const tmp = path.join(DATA, 'tmp');
  for (const f of await fsp.readdir(tmp).catch(() => [])) {
    const p = path.join(tmp, f);
    const st = await fsp.stat(p).catch(() => null);
    if (st && Date.now() - st.mtimeMs > 6 * 3600 * 1000) fsp.rm(p, { force: true, recursive: true }).catch(() => {});
  }
}, 60 * 60 * 1000).unref();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Aurora signer ${VERSION} on :${PORT}`);
  console.log(`  public base : ${PUBLIC}`);
  console.log(`  data dir    : ${DATA}`);
  hasZsign().then((ok) => console.log(`  zsign       : ${ok ? 'available' : 'MISSING — build the Docker image'}`));
});
