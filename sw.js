/* সুমা · Suma — service worker (PWA, offline shell) */
const CACHE = 'suma-v4';
// রিলেটিভ পাথ — যেকোনো ফোল্ডারে হোস্ট করলেও কাজ করবে
const SHELL = [
  './',
  './index.html',
  './suma.html',
  './manifest.json',
  './assets/css/styles.css',
  './assets/js/app.js',
  './assets/js/ctx.js',
  './assets/js/views.js',
  './assets/js/util.js',
  './assets/js/i18n.js',
  './assets/js/icons.js',
  './assets/js/themes.js',
  './assets/js/firebase-config.js',
  './assets/js/services/demo-service.js',
  './assets/js/services/firebase-service.js',
  './assets/img/icon-512.png',
  './assets/img/icon-192.png',
  './assets/img/favicon-32.png',
  './assets/img/aditya-solutions-logo.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.allSettled(SHELL.map(u => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Firebase SDK (CDN) — ক্যাশ আগে, অফলাইনেও যেন লাইভ মোড চালু হয়
  if (url.hostname === 'www.gstatic.com'){
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  const isShell = /\.(js|css|html)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (isShell){
    // নেটওয়ার্ক আগে (আপডেট সঙ্গে সঙ্গে), অফলাইনে ক্যাশ
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then(hit =>
        hit || caches.match('./index.html') || caches.match('./suma.html')))
    );
  } else {
    // ছবি/আইকন — ক্যাশ আগে
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }))
    );
  }
});
