/* Builds every deliverable ZIP, then SHA256SUMS.txt + MANIFEST.txt.
   Run: node scripts/package.mjs
   Output:
     downloads/Aurora/  the files the app and the user download
     dist/       archives plus the staged Vercel bundle
*/
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'backend/signer/package.json'));
const AdmZip = require('adm-zip');

const root = process.cwd();
const dist = path.join(root, 'dist');
const dl = path.join(root, 'downloads', 'Aurora');
const stage = path.join(dist, 'vercel');
fs.mkdirSync(dist, { recursive: true });
fs.mkdirSync(dl, { recursive: true });

/* pcanywhere and .cloud-attachments are local-only folders: gitignored, never shipped.
   desktop/resources/bin holds fetched vendor binaries; the workflows download them. */
const SKIP = /(^|[\\/])(node_modules|data(-[\w-]+)?|release|ui|\.git|\.freebuff|temp|test-fixtures|dist|downloads|afterhour|nightfall|pcanywhere|\.cloud-attachments|_shots_tmp|resources[\\/]bin)([\\/]|$)/;
const SKIP_FILE = /(\.DS_Store|Thumbs\.db|\.log|\.env(\.local)?)$/;

function addTree(zip, base, prefix = '') {
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(base, full);
      if (SKIP.test(full) || SKIP_FILE.test(entry.name)) continue;
      // `_` marks a scratch file or render folder, the same rule MANIFEST.txt uses.
      if (entry.name.startsWith('_')) continue;
      if (entry.isDirectory()) walk(full);
      else zip.addFile(prefix + rel.split(path.sep).join('/'), fs.readFileSync(full));
    }
  };
  walk(base);
}

/* Staging lives under dist/, which addTree skips. This walker skips only noise. */
function addStage(zip, base) {
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_FILE.test(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const rel = path.relative(base, full).split(path.sep).join('/');
      if (entry.isDirectory()) walk(full);
      else zip.addFile(rel, fs.readFileSync(full));
    }
  };
  walk(base);
}

function addFile(zip, file, name) {
  if (fs.existsSync(file)) zip.addFile(name || path.basename(file), fs.readFileSync(file));
}

function save(zip, target) {
  zip.writeZip(target);
  const kb = (fs.statSync(target).size / 1024).toFixed(0);
  console.log(`  ${path.relative(root, target).padEnd(40)} ${kb} KB`);
}

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const writeSums = (file, names) => fs.writeFileSync(file, names.map((n) => `${sha(path.join(dl, n))}  ${n}`).join('\n') + '\n');

/* ---------- 1. client + source bundles ---------- */
console.log('client sources');
{
  const z = new AdmZip();
  addTree(z, path.join(root, 'ios'), 'ios/');
  addFile(z, path.join(root, '.github/workflows/build-ipa.yml'), '.github/workflows/build-ipa.yml');
  addFile(z, path.join(root, 'docs/COMPATIBILITY.md'), 'docs/COMPATIBILITY.md');
  addFile(z, path.join(root, 'DEPLOY.md'), 'DEPLOY.md');
  addFile(z, path.join(root, 'README.md'), 'README.md');
  save(z, path.join(dl, 'aurora-ios.zip'));
}
{
  const z = new AdmZip();
  addTree(z, path.join(root, 'desktop'), 'desktop/');
  addFile(z, path.join(root, '.github/workflows/build-exe.yml'), '.github/workflows/build-exe.yml');
  addFile(z, path.join(root, '.github/workflows/build-dmg.yml'), '.github/workflows/build-dmg.yml');
  addFile(z, path.join(root, 'README.md'), 'README.md');
  save(z, path.join(dl, 'aurora-windows.zip'));
}
{
  const z = new AdmZip();
  addTree(z, path.join(root, 'backend/signer'), 'aurora-signer/');
  save(z, path.join(dl, 'aurora-signer.zip'));
}
{
  const z = new AdmZip();
  addTree(z, path.join(root, 'tweak'), 'tweak/');
  addFile(z, path.join(root, 'docs/COMPATIBILITY.md'), 'docs/COMPATIBILITY.md');
  save(z, path.join(dl, 'aurora-tweak-source.zip'));
}
{
  const z = new AdmZip();
  addTree(z, path.join(root, 'backend'), 'backend/');
  addTree(z, path.join(root, 'api'), 'api/');
  addTree(z, path.join(root, 'lib'), 'lib/');
  addTree(z, path.join(root, 'catalog'), 'catalog/');
  addFile(z, path.join(root, 'package.json'), 'package.json');
  addFile(z, path.join(root, 'vercel.json'), 'vercel.json');
  addFile(z, path.join(root, 'DEPLOY.md'), 'DEPLOY.md');
  addFile(z, path.join(root, 'docs/API.md'), 'docs/API.md');
  save(z, path.join(dl, 'aurora-backend.zip'));
  fs.copyFileSync(path.join(dl, 'aurora-backend.zip'), path.join(dist, 'aurora-backend.zip'));
}

/* ---------- 2. manifest (before the complete ZIP, so it is current) ---------- */
function manifest() {
  const lines = ['Aurora 2.0 — source manifest', 'Generated: ' + new Date().toISOString(), ''];
  const walk = (dir, indent) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => !/^(node_modules|data|\.git|\.freebuff|dist|downloads|temp|test-fixtures|ui|release|afterhour|nightfall|pcanywhere|\.cloud-attachments)$/.test(e.name))
      .filter((e) => !/\.(log|DS_Store)$/.test(e.name))
      .filter((e) => !/^_/.test(e.name))
      .sort((a, b) => (a.isDirectory() === b.isDirectory() ? a.name.localeCompare(b.name) : a.isDirectory() ? -1 : 1));
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        lines.push(indent + e.name + '/');
        if (indent.length < 12) walk(full, indent + '  ');
      } else {
        lines.push(indent + e.name);
      }
    }
  };
  walk(root, '');
  lines.push('', 'ZIPs: dist/aurora-*.zip and downloads/Aurora/aurora-*.zip.');
  lines.push('Deploy: unzip downloads/Aurora/aurora-vercel.zip and run `npx vercel deploy --prod`.');
  lines.push('Checksums: SHA256SUMS.txt (all archives) and downloads/Aurora/SHA256SUMS.txt (the downloads folder).');
  fs.writeFileSync(path.join(root, 'MANIFEST.txt'), lines.join('\n') + '\n');
  console.log('  MANIFEST.txt written (' + lines.length + ' lines)');
}
console.log('manifest');
manifest();

/* ---------- 3. complete source ---------- */
console.log('complete source');
{
  const z = new AdmZip();
  addTree(z, root, 'aurora/');
  z.deleteFile('aurora/SHA256SUMS.txt');
  save(z, path.join(dl, 'aurora-complete.zip'));
  fs.copyFileSync(path.join(dl, 'aurora-complete.zip'), path.join(dist, 'aurora-complete.zip'));
}

/* ---------- 4. checksums that ship inside the downloads folder ---------- */
const bundled = ['aurora-ios.zip', 'aurora-windows.zip', 'aurora-signer.zip', 'aurora-tweak-source.zip', 'aurora-backend.zip', 'aurora-complete.zip'];
const bundleFiles = bundled.concat('DEPLOY.md');
/* A clean checkout has no downloads/Aurora/DEPLOY.md: downloads is gitignored.
   Put it in place before hashing or the package step fails on CI. */
fs.copyFileSync(path.join(root, 'DEPLOY.md'), path.join(dl, 'DEPLOY.md'));
const appVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const builtArtifacts = ['Aurora-unsigned.ipa', 'Aurora-Portable-' + appVersion + '.exe', 'Aurora-' + appVersion + '-arm64.dmg', 'Aurora-' + appVersion + '.dmg']
  .filter((n) => fs.existsSync(path.join(dl, n)));
/* The live site serves the IPA and the Windows portable EXE, so a user can
   download both without a GitHub account. The 100 MB DMG stays out: it would
   push the deploy over the 100 MB Hobby upload limit. */
const deployBuilt = builtArtifacts.filter((n) => n.endsWith('.ipa') || /-Portable-.*\.exe$/i.test(n));
const deployFiles = bundleFiles.concat(deployBuilt);
const deployBytes = deployFiles.reduce((n, f) => n + fs.statSync(path.join(dl, f)).size, 0);
if (deployBytes > 95 * 1000 * 1000) throw new Error('Deploy bundle is over the Vercel 100 MB limit: ' + deployBytes + ' bytes');
const builtInfo = {
  version: appVersion,
  generatedAt: new Date().toISOString(),
  files: builtArtifacts.map((n) => ({ file: n, size: fs.statSync(path.join(dl, n)).size, sha256: sha(path.join(dl, n)) }))
};
fs.writeFileSync(path.join(dl, 'built.json'), JSON.stringify(builtInfo, null, 2) + '\n');
/* version.json: one file that names the release, every built file, its size and hash.
   The 100 MB DMG is too big for the Vercel bundle, so its entry carries the
   release download URL instead of a copy inside the bundle. */
const releaseBase = 'https://github.com/uzairahm014/aurora-suite/releases/download/v' + appVersion + '/';
const versionFiles = builtInfo.files.map((f) => (/\.dmg$/i.test(f.file) ? { ...f, url: releaseBase + f.file } : f));
const versionInfo = { version: appVersion, built: builtInfo.generatedAt, files: versionFiles };
fs.writeFileSync(path.join(dl, 'version.json'), JSON.stringify(versionInfo, null, 2) + '\n');
writeSums(path.join(dl, 'SHA256SUMS.txt'), bundleFiles);
console.log(`  downloads/Aurora/SHA256SUMS.txt for the bundle (${bundleFiles.length} files)`);
if (builtArtifacts.length) console.log('  built artifacts: ' + builtArtifacts.join(', '));

/* ---------- 5. Vercel deployment bundle ---------- */
console.log('search index');
await import('./build-search-index.mjs');

console.log('vercel bundle');
/* Rebuilds must not nest the previous bundle inside the new one. */
fs.rmSync(path.join(dl, 'aurora-vercel.zip'), { force: true });
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
for (const f of ['index.html', 'start.html', 'my-iphone.html', 'search-index.json', 'guides.json', 'phone-test.html', 'manifest.webmanifest', 'sw.js', 'ios-signing.html', 'free-signing.html', 'transfer-media.html', 'flash-ios.html', 'iphone-tools.html', 'guides.html', '4f9a2c7e8b1d6a3f5e0c9b7d2a6f4c81.txt', 'vercel.json', 'DEPLOY.md', 'robots.txt', 'sitemap.xml']) {
  fs.copyFileSync(path.join(root, f), path.join(stage, f));
}
fs.copyFileSync(path.join(dl, 'version.json'), path.join(stage, 'version.json'));
fs.copyFileSync(path.join(root, 'deploy/README.md'), path.join(stage, 'README.md'));
fs.copyFileSync(path.join(root, 'deploy/package.json'), path.join(stage, 'package.json'));
for (const d of ['assets', 'catalog', 'api', 'lib']) {
  fs.cpSync(path.join(root, d), path.join(stage, d), { recursive: true });
}
/* The deploy bundle carries the source ZIPs, docs and the built files the site serves. */
fs.mkdirSync(path.join(stage, 'downloads', 'Aurora'), { recursive: true });
for (const n of deployFiles) {
  fs.copyFileSync(path.join(dl, n), path.join(stage, 'downloads', 'Aurora', n));
}
/* The bundle lists and ships exactly the built files it serves. */
fs.writeFileSync(path.join(stage, 'downloads/Aurora/built.json'), JSON.stringify({
  version: appVersion,
  generatedAt: new Date().toISOString(),
  files: deployBuilt.map((n) => ({ file: n, size: fs.statSync(path.join(dl, n)).size, sha256: sha(path.join(dl, n)) }))
}, null, 2) + '\n');
fs.writeFileSync(path.join(stage, 'version.json'), JSON.stringify({
  version: appVersion,
  built: new Date().toISOString(),
  files: versionFiles
}, null, 2) + '\n');
/* The checksums that ship inside the bundle must match the files beside them. */
{
  fs.writeFileSync(path.join(stage, 'downloads/Aurora/SHA256SUMS.txt'),
    deployFiles.map((n) => `${sha(path.join(stage, 'downloads', 'Aurora', n))}  ${n}`).join('\n') + '\n');
  const inner = fs.readFileSync(path.join(stage, 'downloads/Aurora/SHA256SUMS.txt'), 'utf8').trim().split('\n');
  for (const line of inner) {
    const [hash, name] = line.split(/\s+/);
    if (sha(path.join(stage, 'downloads', 'Aurora', name)) !== hash) throw new Error('Bundled download mismatch: ' + name);
  }
  console.log(`  bundled checksums: ${inner.length} files verified`);
}
{
  const built = JSON.parse(fs.readFileSync(path.join(stage, 'downloads/Aurora/built.json'), 'utf8'));
  const claimed = (built.files || []).map((f) => f.file);
  if (claimed.some((f) => !deployBuilt.includes(f))) throw new Error('The deploy bundle claims built binaries it does not ship');
  for (const n of deployBuilt) if (!claimed.includes(n)) throw new Error('The deploy bundle ships ' + n + ' but does not list it');
}
{
  const z = new AdmZip();
  addStage(z, stage);
  save(z, path.join(dl, 'aurora-vercel.zip'));

  const names = new Set(z.getEntries().map((e) => e.entryName));
  const required = [
    'index.html', 'ios-signing.html', 'free-signing.html', 'transfer-media.html', 'flash-ios.html', 'iphone-tools.html', 'guides.html',
    'assets/js/iphone-data.js', 'assets/js/views-toolkit.js', 'assets/toolkit.css',
    '4f9a2c7e8b1d6a3f5e0c9b7d2a6f4c81.txt',
    'vercel.json', 'package.json', 'README.md', 'DEPLOY.md',
    'api/health.js', 'api/catalog.js', 'api/ipsw.js', 'api/sign.js',
    'api/premium/[action].js',
    'lib/util.js', 'lib/ipsw.js', 'lib/premium.js', 'lib/launch.js',
    'robots.txt', 'sitemap.xml', 'assets/img/aurora-social.png',
    'catalog/apps.json', 'catalog/ipsw.json',
    'downloads/Aurora/aurora-ios.zip', 'downloads/Aurora/aurora-signer.zip', 'downloads/Aurora/aurora-backend.zip', 'downloads/Aurora/SHA256SUMS.txt'
  ];
  for (const n of deployBuilt) required.push('downloads/Aurora/' + n);
  const missing = required.filter((r) => !names.has(r));
  if (missing.length) throw new Error('Deploy bundle is missing: ' + missing.join(', '));
  if (names.has('package.json') && JSON.parse(fs.readFileSync(path.join(stage, 'package.json'), 'utf8')).scripts) {
    throw new Error('Deploy package.json must not advertise scripts the bundle cannot run');
  }
  console.log(`  deploy bundle checked: ${names.size} entries, 0 missing`);
}
fs.copyFileSync(path.join(dl, 'aurora-vercel.zip'), path.join(dist, 'aurora-frontend.zip'));

/* Outer checksums: source, built binaries and the bundle itself. */
const outerNames = bundleFiles.concat(builtArtifacts, 'aurora-vercel.zip');
writeSums(path.join(dl, 'SHA256SUMS.txt'), outerNames);
console.log(`  downloads/Aurora/SHA256SUMS.txt for the folder (${outerNames.length} files, includes the bundle)`);

/* ---------- 6. separate iOS + tweak source zips ---------- */
console.log('source archives');
{
  const z = new AdmZip();
  addTree(z, path.join(root, 'ios'), 'ios/');
  addFile(z, path.join(root, 'docs/COMPATIBILITY.md'), 'docs/COMPATIBILITY.md');
  save(z, path.join(dist, 'aurora-ios-source.zip'));
}
{
  const z = new AdmZip();
  addTree(z, path.join(root, 'tweak'), 'tweak/');
  addFile(z, path.join(root, 'docs/COMPATIBILITY.md'), 'docs/COMPATIBILITY.md');
  save(z, path.join(dist, 'aurora-tweak-source.zip'));
}

/* ---------- 8. mirror into the desktop app ---------- */
console.log('desktop ui');
{
  const ui = path.join(root, 'desktop/ui');
  fs.rmSync(ui, { recursive: true, force: true });
  fs.mkdirSync(ui, { recursive: true });
  fs.copyFileSync(path.join(root, 'index.html'), path.join(ui, 'index.html'));
  // The site pages ship inside the app too, so /start, /my-iphone, /free-signing
  // and the phone test open from the menu with no network.
  for (const f of ['start.html', 'my-iphone.html', 'free-signing.html', 'phone-test.html', 'guides.html', 'ios-signing.html', 'transfer-media.html', 'flash-ios.html', 'iphone-tools.html', 'sw.js', 'manifest.webmanifest', 'search-index.json', 'guides.json', 'sitemap.xml', 'robots.txt', 'version.json']) {
    const from = f === 'version.json' ? path.join(dl, f) : path.join(root, f);
    if (fs.existsSync(from)) fs.copyFileSync(from, path.join(ui, f));
  }
  fs.cpSync(path.join(root, 'assets'), path.join(ui, 'assets'), { recursive: true });
  fs.cpSync(path.join(root, 'catalog'), path.join(ui, 'catalog'), { recursive: true });
  const uiDownloads = bundleFiles.concat(builtArtifacts.filter((n) => n.endsWith('.ipa')));
  fs.mkdirSync(path.join(ui, 'downloads', 'Aurora'), { recursive: true });
  for (const n of uiDownloads) fs.copyFileSync(path.join(dl, n), path.join(ui, 'downloads', 'Aurora', n));
  fs.writeFileSync(path.join(ui, 'downloads/Aurora/built.json'), JSON.stringify({
    generatedAt: new Date().toISOString(),
    files: uiDownloads.filter((n) => n.endsWith('.ipa')).map((n) => ({ file: n, size: fs.statSync(path.join(dl, n)).size }))
  }, null, 2) + '\n');
  fs.writeFileSync(path.join(ui, 'downloads/Aurora/SHA256SUMS.txt'),
    uiDownloads.map((n) => `${sha(path.join(dl, n))}  ${n}`).join('\n') + '\n');
  console.log('  desktop/ui ready');
}

/* ---------- 9. root checksums + verification ---------- */
const targets = [
  'dist/aurora-complete.zip',
  'dist/aurora-frontend.zip',
  'dist/aurora-backend.zip',
  'dist/aurora-ios-source.zip',
  'dist/aurora-tweak-source.zip',
  'downloads/Aurora/aurora-ios.zip',
  'downloads/Aurora/aurora-windows.zip',
  'downloads/Aurora/aurora-signer.zip',
  'downloads/Aurora/aurora-tweak-source.zip',
  'downloads/Aurora/aurora-complete.zip',
  'downloads/Aurora/aurora-vercel.zip',
  'downloads/Aurora/SHA256SUMS.txt'
].filter((f) => fs.existsSync(path.join(root, f)));

fs.writeFileSync(path.join(root, 'SHA256SUMS.txt'), targets.map((rel) => sha(path.join(root, rel)) + '  ' + rel).join('\n') + '\n');

let mismatches = 0;
const rootLines = fs.readFileSync(path.join(root, 'SHA256SUMS.txt'), 'utf8').trim().split('\n');
for (const line of rootLines) {
  const [hash, rel] = line.split(/\s+/);
  if (sha(path.join(root, rel)) !== hash) { mismatches++; console.error('  MISMATCH', rel); }
}
console.log(`  SHA256SUMS.txt: ${rootLines.length} files, ${mismatches} mismatches`);

const checkFolder = (label, expected) => {
  const lines = fs.readFileSync(path.join(dl, 'SHA256SUMS.txt'), 'utf8').trim().split('\n');
  let bad = 0;
  if (lines.length !== expected) { bad++; console.error(`  ${label}: expected ${expected} lines, got ${lines.length}`); }
  for (const line of lines) {
    const [hash, name] = line.split(/\s+/);
    if (sha(path.join(dl, name)) !== hash) { bad++; console.error('  DOWNLOAD MISMATCH', name); }
  }
  console.log(`  downloads/SHA256SUMS.txt: ${lines.length} files, ${bad ? 'FAILED' : 'verified'}`);
  return bad;
};
mismatches += checkFolder('downloads', outerNames.length);

if (mismatches) process.exitCode = 1;
console.log('\ndone.');
