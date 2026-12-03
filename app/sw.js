// Service worker: caches the app so it works fully offline (flight mode).
// Bump VERSION after every change, so phones load the new files.
const VERSION = 'liftrack-v5';
const FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/icons.js', 'js/calc.js', 'js/csv.js', 'js/store.js', 'js/device.js', 'js/ui.js', 'js/actions.js',
  'js/views/home.js', 'js/views/training.js', 'js/views/summary.js', 'js/views/builder.js',
  'js/views/picker.js', 'js/views/timerModal.js', 'js/views/other.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// cache first, network as fallback (the app never needs the network)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
