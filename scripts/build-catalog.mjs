/* Generates catalog/apps.json from the single source of truth in assets/js/catalog.js */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const src = fs.readFileSync(path.join(root, 'assets/js/catalog.js'), 'utf8');

const sandbox = { A: {} };
const fn = new Function('window', src + '\nreturn window.A;');
const A = fn(sandbox);

const payload = {
  version: 1,
  generatedAt: new Date().toISOString(),
  licenseNote: 'Open-source and freely distributable software. Aurora indexes sources; it does not re-host App Store binaries.',
  categories: A.categories,
  apps: A.seedApps.map((a) => ({
    id: a.id,
    name: a.name,
    developer: a.developer,
    bundleId: a.bundleId,
    category: a.category,
    version: a.version,
    size: a.size,
    minOS: a.minOS,
    license: a.license,
    desc: a.desc,
    repo: a.repo,
    ipaUrl: a.ipaUrl,
    hue: a.hue
  }))
};

fs.mkdirSync(path.join(root, 'catalog'), { recursive: true });
fs.writeFileSync(path.join(root, 'catalog/apps.json'), JSON.stringify(payload, null, 2) + '\n');
console.log(`catalog: ${payload.apps.length} apps → catalog/apps.json`);
