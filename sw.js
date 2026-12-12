/* Aurora service worker: keeps the guide pages, the phone test, the icons and the
   manifest on the device, so they open with the network off after one visit. */
const VERSION = 'aurora-pages-v5';
const CORE = [
  '/',
  '/guides.html',
  '/start',
  '/start.html',
  '/my-iphone',
  '/my-iphone.html',
  '/guides.json',
  '/search-index.json',
  '/ios-signing.html',
  '/free-signing.html',
  '/free-signing',
  '/transfer-media.html',
  '/flash-ios.html',
  '/iphone-tools.html',
  '/phone-test.html',
  '/phone-test',
  '/manifest.webmanifest',
  '/assets/pages.css',
  '/assets/js/guide.js',
  '/assets/img/icon-180.png',
  '/assets/img/icon-192.png',
  '/assets/img/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // One missing file must not stop the whole install.
    await Promise.all(CORE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('aurora-pages-') && n !== VERSION).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function put(request, response) {
  try {
    const copy = response.clone();
    const cache = await caches.open(VERSION);
    await cache.put(request, copy);
  } catch (err) { /* a failed cache write must not break the reply */ }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) put(request, fresh);
        return fresh;
      } catch (err) {
        const cache = await caches.open(VERSION);
        const hit = (await cache.match(request)) || (await cache.match(url.pathname)) || (await cache.match('/guides.html'));
        if (hit) return hit;
        return new Response(
          '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<title>Offline — Aurora</title><body style="background:#06070c;color:#e8ecf6;font:16px/1.6 sans-serif;padding:24px">' +
          '<h1>You are offline</h1><p>This page was not saved yet. Open it once with the network on, then it opens offline.</p></body>',
          { headers: { 'content-type': 'text/html; charset=utf-8' } }
        );
      }
    })());
    return;
  }

  event.respondWith((async () => {
    // A data file such as guides.json changes with each build, so try the network first.
    if (/\.json$/.test(url.pathname)) {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) put(request, fresh);
        return fresh;
      } catch (err) {
        const cached = await caches.match(request);
        if (cached) return cached;
        throw err;
      }
    }
    const hit = await caches.match(request, { ignoreSearch: false });
    if (hit) return hit;
    try {
      const fresh = await fetch(request);
      if (fresh && fresh.ok) put(request, fresh);
      return fresh;
    } catch (err) {
      const fallback = await caches.match(request, { ignoreSearch: true });
      return fallback || Response.error();
    }
  })());
});
