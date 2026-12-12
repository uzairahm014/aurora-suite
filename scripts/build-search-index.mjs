/* Builds search-index.json: the titles, the step text and the answers of every
   page, so the search box works offline from one small file. */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
export const PAGES = [
  'guides.html',
  'start.html',
  'ios-signing.html',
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
