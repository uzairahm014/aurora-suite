/* Aurora Studio API — real, dependency-free service.
   - scrypt password hashing, HMAC-signed bearer tokens
   - themes, reviews, favourites, downloads, preferences, compatibility
   - JSON persistence with atomic writes; the SQL schema in schema.sql matches

   Run:  PORT=8790 node backend/studio/server.mjs
   Env:  STUDIO_SECRET (recommended), DATA_DIR (default ./data) */
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(HERE, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PORT = Number(process.env.PORT || 8790);
const MAX_BODY = 256 * 1024;

fs.mkdirSync(DATA_DIR, { recursive: true });

const secretFile = path.join(DATA_DIR, '.secret');
const SECRET = process.env.STUDIO_SECRET || (fs.existsSync(secretFile)
  ? fs.readFileSync(secretFile, 'utf8').trim()
  : (() => { const s = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(secretFile, s); return s; })());

function emptyDb() {
  return { users: [], themes: [], reviews: [], favorites: [], downloads: [], preferences: [], compatibility: [] };
}

function loadDb() {
  if (!fs.existsSync(DB_FILE)) {
    const db = emptyDb();
    seed(db);
    saveDb(db);
    return db;
  }
  try { return Object.assign(emptyDb(), JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); }
  catch { return emptyDb(); }
}

function saveDb(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

function seed(db) {
  const at = Date.now();
  const themes = [
    ['aurora-neon', 'Aurora Neon', 'Futuristic', 'Liquid cyan-to-magenta light with glass icons.', ['#6ee7ff', '#7c5cff', '#ff4ecd'], 'aurora', 'SF Pro Rounded', 'glass', ['neon', 'fluid'], 18420],
    ['cyber-grid', 'Cyber Grid', 'Gaming', 'Perspective grid and scanlines.', ['#00ffc6', '#00a3ff', '#ff00a8'], 'neonGrid', 'Menlo', 'neon', ['cyberpunk', 'grid'], 15210],
    ['true-oled', 'True OLED', 'Minimal', 'Pure-black canvas for OLED panels.', ['#0b0b0f', '#1b1b26', '#6ee7ff'], 'starfield', 'SF Pro Display', 'mono', ['oled', 'black'], 22890]
  ];
  for (const [id, name, category, description, palette, wallpaper, font, icon, tags, downloads] of themes) {
    db.themes.push({
      id, name, authorId: null, authorName: 'Aurora Studio', category, description,
      palette, wallpaper, font, icon, tags, priceCents: 0, published: true, demo: true,
      downloads, createdAt: at
    });
  }
  const compat = [
    ['cc-glass', 27, 'rootless', 'blocked', 'No rootless jailbreak exists for iOS 27.'],
    ['status-battery', 27, 'rootless', 'blocked', 'No rootless jailbreak exists for iOS 27.'],
    ['springs', 27, 'rootless', 'blocked', 'No rootless jailbreak exists for iOS 27.'],
    ['theme-engine', 27, 'stock', 'works', 'Works with a normal install and Shortcuts.'],
    ['back-tap-pro', 27, 'shortcuts', 'works', 'Uses Settings → Accessibility → Touch → Back Tap.']
  ];
  for (const [tweakId, iosMajor, requirement, verdict, reason] of compat) {
    db.compatibility.push({ tweakId, iosMajor, requirement, verdict, reason });
  }
}

const db = loadDb();

/* ---------------- crypto ---------------- */
const b64u = (buf) => Buffer.from(buf).toString('base64url');
const uid = () => crypto.randomBytes(9).toString('base64url');

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return salt.toString('hex') + ':' + hash.toString('hex');
}

function checkPassword(password, stored) {
  const [saltHex, hashHex] = String(stored).split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function sign(payload) {
  const body = b64u(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return body + '.' + mac;
}

function verify(token) {
  const [body, mac] = String(token || '').split('.');
  if (!body || !mac) return null;
  const expect = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (mac.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expect))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}

const tokenFor = (user) => sign({ sub: user.id, role: user.role, exp: Date.now() + 7 * 864e5 });
const userFor = (req) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = verify(token);
  return payload ? db.users.find((u) => u.id === payload.sub) || null : null;
};

/* ---------------- helpers ---------------- */
const json = (res, status, body) => {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(data),
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type,authorization',
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
    'cache-control': 'no-store'
  });
  res.end(data);
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) { reject(new Error('Body too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const str = (v, max = 200) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const emailOk = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

const publicTheme = (t) => {
  const reviews = db.reviews.filter((r) => r.themeId === t.id);
  const rating = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : null;
  return Object.assign({}, t, { rating: rating ? +rating.toFixed(1) : null, reviewCount: reviews.length });
};

/* naive per-IP rate limit for auth routes */
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const rec = hits.get(ip) || { count: 0, reset: now + 60000 };
  if (now > rec.reset) { rec.count = 0; rec.reset = now + 60000; }
  rec.count++;
  hits.set(ip, rec);
  return rec.count > 30;
}

/* ---------------- routes ---------------- */
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname.replace(/\/+$/, '') || '/';
  const ip = req.socket.remoteAddress || 'local';

  try {
    if (p === '/api/health') {
      return json(res, 200, { ok: true, service: 'aurora-studio', version: '2.0.0', themes: db.themes.length, users: db.users.length });
    }

    if (p === '/api/auth/register' && req.method === 'POST') {
      if (limited(ip)) return json(res, 429, { error: 'Too many attempts' });
      const body = await readBody(req);
      if (!emailOk(body.email)) return json(res, 400, { error: 'Valid email required' });
      if (typeof body.password !== 'string' || body.password.length < 8) return json(res, 400, { error: 'Password must be at least 8 characters' });
      if (db.users.some((u) => u.email === body.email.toLowerCase())) return json(res, 409, { error: 'Email already registered' });
      const user = {
        id: uid(), email: body.email.toLowerCase(), passwordHash: hashPassword(body.password),
        displayName: str(body.displayName, 60) ? body.displayName.trim() : body.email.split('@')[0],
        role: db.users.length === 0 ? 'admin' : 'user', createdAt: Date.now()
      };
      db.users.push(user); saveDb(db);
      return json(res, 201, { token: tokenFor(user), user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role } });
    }

    if (p === '/api/auth/login' && req.method === 'POST') {
      if (limited(ip)) return json(res, 429, { error: 'Too many attempts' });
      const body = await readBody(req);
      const user = db.users.find((u) => u.email === String(body.email || '').toLowerCase());
      if (!user || !checkPassword(String(body.password || ''), user.passwordHash)) return json(res, 401, { error: 'Wrong email or password' });
      return json(res, 200, { token: tokenFor(user), user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role } });
    }

    if (p === '/api/me' && req.method === 'GET') {
      const user = userFor(req);
      if (!user) return json(res, 401, { error: 'Sign in first' });
      const favorites = db.favorites.filter((f) => f.userId === user.id).map((f) => f.themeId);
      const prefs = db.preferences.find((x) => x.userId === user.id);
      return json(res, 200, { user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role }, favorites, preferences: prefs ? prefs.data : {} });
    }

    if (p === '/api/themes' && req.method === 'GET') {
      const q = (url.searchParams.get('q') || '').toLowerCase();
      const category = url.searchParams.get('category') || '';
      const sort = url.searchParams.get('sort') || 'popular';
      let list = db.themes.filter((t) => t.published);
      if (category && category !== 'All') list = list.filter((t) => t.category.toLowerCase() === category.toLowerCase());
      if (q) list = list.filter((t) => (t.name + ' ' + t.description + ' ' + t.tags.join(' ') + ' ' + t.authorName).toLowerCase().includes(q));
      const scored = list.map(publicTheme);
      if (sort === 'rating') scored.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      else if (sort === 'new') scored.sort((a, b) => b.createdAt - a.createdAt);
      else scored.sort((a, b) => b.downloads - a.downloads);
      return json(res, 200, { count: scored.length, themes: scored });
    }

    const themeMatch = p.match(/^\/api\/themes\/([\w-]+)$/);
    if (themeMatch && req.method === 'GET') {
      const theme = db.themes.find((t) => t.id === themeMatch[1]);
      if (!theme) return json(res, 404, { error: 'Theme not found' });
      const reviews = db.reviews.filter((r) => r.themeId === theme.id).map((r) => ({
        id: r.id, rating: r.rating, body: r.body, createdAt: r.createdAt,
        author: (db.users.find((u) => u.id === r.userId) || {}).displayName || 'User'
      }));
      return json(res, 200, { theme: publicTheme(theme), reviews });
    }

    if (p === '/api/themes' && req.method === 'POST') {
      const user = userFor(req);
      if (!user) return json(res, 401, { error: 'Sign in first' });
      const body = await readBody(req);
      if (!str(body.name, 80)) return json(res, 400, { error: 'Name required' });
      if (!Array.isArray(body.palette) || body.palette.length < 2 || !body.palette.every(isHex)) return json(res, 400, { error: 'Palette needs 2+ hex colours' });
      const theme = {
        id: uid(), name: body.name.trim(), authorId: user.id, authorName: user.displayName,
        category: str(body.category, 40) ? body.category.trim() : 'Custom',
        description: str(body.description, 400) ? body.description.trim() : '',
        palette: body.palette.slice(0, 4), wallpaper: str(body.wallpaper, 30) ? body.wallpaper : 'aurora',
        font: str(body.font, 60) ? body.font : 'SF Pro Display', icon: str(body.icon, 20) ? body.icon : 'glass',
        tags: Array.isArray(body.tags) ? body.tags.filter((t) => str(t, 24)).slice(0, 8) : [],
        priceCents: Number.isInteger(body.priceCents) ? Math.max(0, Math.min(9999, body.priceCents)) : 0,
        published: true, demo: false, downloads: 0, createdAt: Date.now()
      };
      db.themes.push(theme); saveDb(db);
      return json(res, 201, { theme: publicTheme(theme) });
    }

    const reviewMatch = p.match(/^\/api\/themes\/([\w-]+)\/review$/);
    if (reviewMatch && req.method === 'POST') {
      const user = userFor(req);
      if (!user) return json(res, 401, { error: 'Sign in first' });
      const theme = db.themes.find((t) => t.id === reviewMatch[1]);
      if (!theme) return json(res, 404, { error: 'Theme not found' });
      const body = await readBody(req);
      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json(res, 400, { error: 'Rating must be 1-5' });
      const existing = db.reviews.find((r) => r.themeId === theme.id && r.userId === user.id);
      if (existing) { existing.rating = rating; existing.body = str(body.body, 500) ? body.body.trim() : ''; }
      else db.reviews.push({ id: uid(), themeId: theme.id, userId: user.id, rating, body: str(body.body, 500) ? body.body.trim() : '', createdAt: Date.now() });
      saveDb(db);
      return json(res, 200, { theme: publicTheme(theme) });
    }

    const favMatch = p.match(/^\/api\/themes\/([\w-]+)\/favorite$/);
    if (favMatch && req.method === 'POST') {
      const user = userFor(req);
      if (!user) return json(res, 401, { error: 'Sign in first' });
      const theme = db.themes.find((t) => t.id === favMatch[1]);
      if (!theme) return json(res, 404, { error: 'Theme not found' });
      const i = db.favorites.findIndex((f) => f.userId === user.id && f.themeId === theme.id);
      if (i >= 0) db.favorites.splice(i, 1); else db.favorites.push({ userId: user.id, themeId: theme.id, addedAt: Date.now() });
      saveDb(db);
      return json(res, 200, { favorited: i < 0 });
    }

    const dlMatch = p.match(/^\/api\/themes\/([\w-]+)\/download$/);
    if (dlMatch && req.method === 'POST') {
      const theme = db.themes.find((t) => t.id === dlMatch[1]);
      if (!theme) return json(res, 404, { error: 'Theme not found' });
      const user = userFor(req);
      theme.downloads++;
      db.downloads.push({ id: uid(), themeId: theme.id, userId: user ? user.id : null, createdAt: Date.now() });
      saveDb(db);
      return json(res, 200, { downloads: theme.downloads, theme: publicTheme(theme) });
    }

    if (p === '/api/preferences' && req.method === 'POST') {
      const user = userFor(req);
      if (!user) return json(res, 401, { error: 'Sign in first' });
      const body = await readBody(req);
      const data = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
      if (JSON.stringify(data).length > 8000) return json(res, 400, { error: 'Preferences too large' });
      const rec = db.preferences.find((x) => x.userId === user.id);
      if (rec) { rec.data = data; rec.updatedAt = Date.now(); }
      else db.preferences.push({ userId: user.id, data, updatedAt: Date.now() });
      saveDb(db);
      return json(res, 200, { saved: true });
    }

    const compatMatch = p.match(/^\/api\/compat\/([\w-]+)$/);
    if (compatMatch && req.method === 'GET') {
      const ios = Number(url.searchParams.get('ios') || 27);
      const row = db.compatibility.find((c) => c.tweakId === compatMatch[1] && c.iosMajor === ios);
      if (!row) return json(res, 200, { known: false, ios, verdict: 'unknown', reason: 'No compatibility row for this iOS version.' });
      return json(res, 200, { known: true, ios, verdict: row.verdict, requirement: row.requirement, reason: row.reason });
    }

    return json(res, 404, { error: 'Not found' });
  } catch (err) {
    return json(res, 400, { error: err.message || 'Bad request' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`aurora-studio api on http://127.0.0.1:${PORT} · ${db.themes.length} themes · ${db.users.length} users`);
});
