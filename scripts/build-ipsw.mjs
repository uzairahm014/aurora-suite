#!/usr/bin/env node
/**
 * Builds catalog/ipsw.json — every IPSW Apple published for iPhone 2G … iPhone X.
 * Source: ipsw.me (metadata only). IPSW files stay on Apple's CDN.
 *
 * Run: node scripts/build-ipsw.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'catalog', 'ipsw.json');
const API = 'https://api.ipsw.me/v4';

// Every iPhone released up to and including iPhone X, in release order.
const DEVICES = [
  'iPhone1,1', 'iPhone1,2', 'iPhone2,1',
  'iPhone3,1', 'iPhone3,2', 'iPhone3,3',
  'iPhone4,1',
  'iPhone5,1', 'iPhone5,2', 'iPhone5,3', 'iPhone5,4',
  'iPhone6,1', 'iPhone6,2',
  'iPhone7,1', 'iPhone7,2',
  'iPhone8,1', 'iPhone8,2', 'iPhone8,4',
  'iPhone9,1', 'iPhone9,3', 'iPhone9,2', 'iPhone9,4',
  'iPhone10,1', 'iPhone10,4', 'iPhone10,2', 'iPhone10,5',
  'iPhone10,3', 'iPhone10,6'
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'Aurora/2.0 (+https://github.com/uzairahm014/aurora-suite)' } });
      if (!r.ok) throw new Error(url + ' → ' + r.status);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) throw e;
      await sleep(1200 * (i + 1));
    }
  }
}

function clean(fw) {
  return {
    v: fw.version,
    b: fw.buildid,
    s: fw.filesize,
    h: fw.sha256sum,
    u: fw.url,
    d: (fw.releasedate || '').slice(0, 10),
    g: !!fw.signed
  };
}

const devices = [];
for (const id of DEVICES) {
  process.stdout.write(id + ' … ');
  const d = await get(`${API}/device/${encodeURIComponent(id)}?type=ipsw`);
  const firmwares = (d.firmwares || []).filter((f) => f && f.url && f.version).map(clean);
  // Newest first; signed builds float to the top inside the same version sort.
  firmwares.sort((a, b) => {
    const pa = a.v.split('.').map(Number), pb = b.v.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pb[i] || 0) - (pa[i] || 0);
      if (diff) return diff;
    }
    return String(b.d).localeCompare(String(a.d));
  });
  devices.push({ id, name: d.name || id, firmwares });
  console.log(firmwares.length + ' builds, ' + firmwares.filter((f) => f.g).length + ' signed');
  await sleep(220);
}

const signed = devices.reduce((n, d) => n + d.firmwares.filter((f) => f.g).length, 0);
const total = devices.reduce((n, d) => n + d.firmwares.length, 0);
const payload = {
  generatedAt: new Date().toISOString(),
  source: 'https://api.ipsw.me/v4',
  note: 'IPSW files are hosted by Apple. Signed means Apple still allows that build to install now.',
  devices,
  totals: { devices: devices.length, firmwares: total, signed }
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(payload));
console.log('\n' + devices.length + ' devices, ' + total + ' builds, ' + signed + ' signed → ' + path.relative(ROOT, OUT) + ' (' + (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB)');
