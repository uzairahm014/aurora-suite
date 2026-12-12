/* Builds search-index.json: the titles, the step text and the answers of every
   page, so the search box works offline from one small file. */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
export const PAGES = [
  'guides.html',
  'start.html',
  'ios-signing.html',
  'free-signing.html',
  'transfer-media.html',
  'flash-ios.html',
  'iphone-tools.html',
  'phone-test.html'
];

const clean = (s) => String(s || '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

function indexPage(file) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const titleTag = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || file;
  const pageTitle = clean(titleTag).split(' — ')[0] || clean(titleTag);
  const body = (html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || '';
  const out = [];
  const st = [];
  let section = pageTitle;
  let head = null;
  let li = null;
  let liNested = false;
  let details = null;
  let inSummary = false;

  const skip = () => st.some((t) => t === 'nav' || t === 'footer' || t === 'script' || t === 'style' || t === 'svg');
  const sink = (raw) => {
    const text = clean(raw);
    if (!text || skip()) return;
    if (head !== null) head += ' ' + text;
    if (li !== null) li += ' ' + text;
    if (details && inSummary) details.q += ' ' + text;
    else if (details) details.a += ' ' + text;
  };

  const token = /<(\/?)([a-zA-Z0-9]+)[^>]*>|([^<]+)/g;
  let m;
  while ((m = token.exec(body))) {
    if (m[3] !== undefined) { sink(m[3]); continue; }
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (!closing) {
      st.push(tag);
      if (tag === 'h1' || tag === 'h2' || tag === 'h3') head = '';
      else if (tag === 'ol' || tag === 'ul') { if (li === null) { li = null; } }
      else if (tag === 'li') { if (li !== null) liNested = true; else { li = ''; liNested = false; } }
      else if (tag === 'details') details = { q: '', a: '' };
      else if (tag === 'summary') inSummary = true;
      continue;
    }
    const at = st.lastIndexOf(tag);
    if (at !== -1) st.length = at;
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      if (head !== null) {
        const text = clean(head);
        if (text) { section = text; out.push({ k: 'title', s: text, x: text }); }
        head = null;
      }
    } else if (tag === 'li') {
      if (li !== null) {
        if (!liNested) {
          const text = clean(li);
          if (text.length > 3) out.push({ k: 'step', s: section, x: text });
        }
        li = null;
        liNested = false;
      }
    } else if (tag === 'summary') {
      inSummary = false;
      if (details) details.q = clean(details.q);
    } else if (tag === 'details') {
      if (details) {
        const a = clean(details.a);
        const q = clean(details.q);
        if (a.length > 3) out.push({ k: 'answer', s: q || section, x: a });
      }
      details = null;
      inSummary = false;
    }
  }

  // Drop repeats: the same text twice adds nothing to a search result list.
  const seen = new Set();
  const entries = out.filter((e) => {
    const key = e.k + '|' + e.x.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((e) => ({ u: file, p: pageTitle, k: e.k, s: e.s.slice(0, 120), x: e.x.slice(0, 400) }));

  return entries;
}

/* The guide pages and their steps, in order, for /my-iphone. The step hash must
   match the one in assets/js/guide.js, or a saved tick will not be found. */
export const GUIDES = [
  { u: 'guides.html', p: 'Guides home' },
  { u: 'ios-signing.html', p: 'Signing guide' },
  { u: 'free-signing.html', p: 'Free Apple ID signing' },
  { u: 'transfer-media.html', p: 'Media transfer guide' },
  { u: 'flash-ios.html', p: 'Flash guide' },
  { u: 'iphone-tools.html', p: '300 iPhone fixes' }
];

const stepHash = (text) => {
  let h = 5381;
  const s = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'track', 'wbr', 'area', 'base', 'col', 'embed', 'param']);

/* A small element tree, so the step list here is exactly `main ol > li` without a
   nested list, the same selector the page script uses. */
function parseHtml(html) {
  const root = { tag: '#root', children: [], parent: null };
  let cur = root;
  const re = /<(\/?)([a-zA-Z0-9]+)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) {
      if (m[4].trim()) cur.children.push({ text: m[4] });
      continue;
    }
    const tag = m[2].toLowerCase();
    if (m[1] === '/') {
      let n = cur;
      while (n && n.tag !== tag) n = n.parent;
      if (n && n.parent) cur = n.parent;
      continue;
    }
    if (tag === 'script' || tag === 'style') {
      const close = new RegExp('</' + tag + '\\s*>', 'i');
      const rest = html.slice(re.lastIndex);
      const hit = rest.match(close);
      if (hit) re.lastIndex += hit.index + hit[0].length;
      continue;
    }
    const el = { tag, children: [], parent: cur };
    cur.children.push(el);
    if (!VOID.has(tag) && !/\/$/.test(m[3] || '')) cur = el;
  }
  return root;
}

function findAll(el, tag, out = []) {
  if (el.tag === tag) out.push(el);
  for (const c of el.children || []) if (c.tag) findAll(c, tag, out);
  return out;
}

function textOf(el) {
  if (el.text !== undefined) return el.text;
  let s = '';
  for (const c of el.children || []) s += (c.tag ? ' ' : '') + textOf(c);
  return s;
}

function stepsOf(file) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const tree = parseHtml(html);
  const main = findAll(tree, 'main')[0] || tree;
  const out = [];
  for (const ol of findAll(main, 'ol')) {
    for (const li of ol.children) {
      if (li.tag !== 'li') continue;
      if (findAll(li, 'ol', []).length) continue;
      const text = clean(textOf(li));
      if (text.length > 3) out.push({ n: out.length + 1, h: stepHash(text), t: text.slice(0, 160) });
    }
  }
  return out;
}

const guides = GUIDES.map((g) => ({
  u: g.u,
  p: g.p,
  steps: fs.existsSync(path.join(root, g.u)) ? stepsOf(g.u) : []
})).filter((g) => g.steps.length);
fs.writeFileSync(path.join(root, 'guides.json'), JSON.stringify({ built: new Date().toISOString(), guides }, null, 0) + '\n');
console.log('  guides.json: ' + guides.length + ' guides, ' + guides.reduce((n, g) => n + g.steps.length, 0) + ' steps');

const all = [];
for (const file of PAGES) {
  if (!fs.existsSync(path.join(root, file))) continue;
  const rows = indexPage(file);
  all.push(...rows);
  console.log('  ' + file + ': ' + rows.length + ' entries');
}
fs.writeFileSync(path.join(root, 'search-index.json'), JSON.stringify({ built: new Date().toISOString(), pages: PAGES, entries: all }) + '\n');
const bytes = fs.statSync(path.join(root, 'search-index.json')).size;
console.log('  search-index.json: ' + all.length + ' entries, ' + Math.round(bytes / 1024) + ' KB');
