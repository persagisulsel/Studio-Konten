const CACHE = 'persagi-medsos-v3';
const ASSETS = ['./','index.html','style.css','app.js','config.js','manifest.webmanifest',
  'icons/icon-192.png','icons/icon-512.png',
  'frames/f1.jpg','frames/f2.jpg','frames/f3.jpg','frames/f4.jpg','frames/f5.jpg','frames/s6.jpg','frames/d4.jpg','frames/d6.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return; // API: jangan di-cache
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.status === 200 && (url.origin === location.origin || url.hostname.includes('fonts.g'))) {
          const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
