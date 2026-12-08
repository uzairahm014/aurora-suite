import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { json, cors } from '../lib/util.js';

/* A static URL literal lets Vercel's file tracing include the catalog in the
   serverless bundle; process.cwd() is not stable across runtimes. */
const CATALOG_FILE = fileURLToPath(new URL('../catalog/apps.json', import.meta.url));

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return json(res, 405, { error: 'GET only' });

  const url = new URL(req.url, 'http://localhost');
  const q = (url.searchParams.get('q') || '').toLowerCase().trim();
  const category = url.searchParams.get('category') || '';
  const limit = Math.min(500, Number(url.searchParams.get('limit') || 100));
  const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));

  let index;
  try {
    index = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
  } catch (e) {
    return json(res, 500, { error: 'Catalog file missing: ' + e.message });
  }

  let apps = index.apps || [];
  if (category && category !== 'All') apps = apps.filter((a) => a.category === category);
  if (q) apps = apps.filter((a) => (a.name + ' ' + a.developer + ' ' + a.bundleId + ' ' + a.desc).toLowerCase().includes(q));

  const page = apps.slice(offset, offset + limit).map((a) => ({
    id: a.id, name: a.name, developer: a.developer, bundleId: a.bundleId,
    category: a.category, version: a.version, size: a.size, minOS: a.minOS,
    license: a.license, desc: a.desc, repo: a.repo, ipaUrl: a.ipaUrl || null,
    hue: a.hue, source: 'Aurora Open Library'
  }));

  json(res, 200, {
    total: apps.length,
    offset,
    limit,
    categories: index.categories || [],
    apps: page,
    note: 'Open-source and freely distributable software only. Aurora does not host App Store binaries.'
  });
}
