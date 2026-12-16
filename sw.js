const CACHE = 'pokeprice-v40';
const SHELL = ['./', 'index.html', 'app/style.css', 'app/lib.js', 'app/town.js', 'app/ja-data.js', 'app/ja.js', 'app/app.js', 'manifest.webmanifest', 'app/icon-192.png', 'app/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Solo il guscio dell'app va in cache; i prezzi arrivano sempre dalla rete.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request))
  );
});
