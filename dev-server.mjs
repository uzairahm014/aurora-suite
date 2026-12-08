#!/usr/bin/env node
/* Aurora dev server — zero dependencies.
   node dev-server.mjs [--port 4173] [--host 0.0.0.0]
   Use --host 0.0.0.0 to open Aurora on a phone over the same Wi-Fi. */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { networkInterfaces } from 'node:os';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i > -1 && args[i + 1] ? args[i + 1] : fallback;
};
const PORT = Number(getArg('port', process.env.PORT || 4173));
const HOST = getArg('host', '127.0.0.1');
const ROOT = resolve(process.cwd());

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.plist': 'application/xml; charset=utf-8',
  '.mobileprovision': 'application/octet-stream',
  '.ipa': 'application/octet-stream',
  '.zip': 'application/zip',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://' + (req.headers.host || 'localhost'));
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const target = normalize(join(ROOT, pathname));
    if (!target.startsWith(ROOT + sep) && target !== ROOT) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    let info;
    try { info = await stat(target); } catch { info = null; }
    if (info && info.isDirectory()) {
      const idx = join(target, 'index.html');
      info = await stat(idx).catch(() => null);
      if (info) return send(idx, res, info);
    }
    if (!info) {
      const fallback = join(ROOT, 'index.html');
      const fb = await stat(fallback).catch(() => null);
      if (fb) { res.writeHead(200, { 'content-type': TYPES['.html'] }); return res.end(await readFile(fallback)); }
      res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
      return;
    }
    return send(target, res, info);
  } catch (err) {
    res.writeHead(500, { 'content-type': 'text/plain' }).end('Server error: ' + err.message);
  }
});

async function send(file, res, info) {
  const body = await readFile(file);
  res.writeHead(200, {
    'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
    'content-length': body.length,
    'cache-control': 'no-store',
    'access-control-allow-origin': '*'
  });
  res.end(body);
}

server.listen(PORT, HOST, () => {
  console.log(`\n  Aurora · http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}\n`);
  if (HOST === '0.0.0.0') {
    for (const [, addrs] of Object.entries(networkInterfaces())) {
      for (const a of addrs || []) {
        if (a.family === 'IPv4' && !a.internal) console.log(`  phone  · http://${a.address}:${PORT}`);
      }
    }
  }
  console.log('');
});
