/* Submit the public pages to IndexNow (Bing, Yandex and other engines).
   Run after a deploy: npm run indexnow
   The key file must be live at /<key>.txt. This is a public key, not a secret. */
import fs from 'node:fs';
import path from 'node:path';

const KEY_FILE = '4f9a2c7e8b1d6a3f5e0c9b7d2a6f4c81.txt';
const HOST = 'aurora-suite.vercel.app';
const BASE = 'https://' + HOST;
const key = fs.readFileSync(path.join(process.cwd(), KEY_FILE), 'utf8').trim();
if (!/^[a-f0-9]{32}$/.test(key)) throw new Error('IndexNow key file is missing or invalid: ' + KEY_FILE);

const urls = ['/', '/ios-signing.html', '/transfer-media.html', '/flash-ios.html', '/iphone-tools.html', '/guides.html']
  .map((p) => BASE + p);

const body = {
  host: HOST,
  key,
  keyLocation: BASE + '/' + KEY_FILE,
  urlList: urls
};

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body)
});
const text = await res.text();
console.log('IndexNow HTTP ' + res.status + (text ? ' ' + text.slice(0, 300) : ''));
console.log(urls.join('\n'));
if (!res.ok) process.exitCode = 1;
