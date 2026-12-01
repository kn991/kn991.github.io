/* Offline support without stale code.

   Cache-first would pin players to whatever version they first loaded, so app
   code uses network-first (fresh when online, cached when not) and only the
   immutable icons are served cache-first. */
const CACHE = 'voidline-v3';
const ASSETS = [
  './', './index.html', './style.css', './manifest.webmanifest', './privacy.html',
  './js/core/util.js', './js/core/save.js', './js/core/audio.js', './js/core/input.js',
  './js/core/haptics.js', './js/core/fx.js', './js/core/gfx.js',
  './js/game/config.js', './js/game/biomes.js', './js/game/world.js', './js/game/player.js',
  './js/game/game.js', './js/game/draw.js',
  './js/meta/skins.js', './js/meta/missions.js', './js/meta/ads.js',
  './js/ui/i18n.js', './js/ui/ui.js', './js/main.js',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Icons never change within a release: serve them from cache.
  if (/\.(png|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
    return;
  }

  // Everything else: try the network, fall back to cache when offline.
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
