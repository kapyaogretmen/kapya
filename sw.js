// Kapya çevrimdışı önbellek: uygulama dosyaları cihazda saklanır, Groq istekleri her zaman internetten gider.
const CACHE = 'kapya-v11';
const FILES = [
  './', './index.html', './style.css', './manifest.webmanifest',
  './js/app.js', './js/character.js', './js/voice.js', './js/match.js', './js/brain.js', './js/lesson.js', './js/words.js', './js/templates.js', './js/lipsync.js', './js/chat.js',
  './vendor/three.module.js', './vendor/three.core.js',
  './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  // önce ağ (güncellemeler hemen gelsin), ağ yoksa önbellek
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))),
  );
});
