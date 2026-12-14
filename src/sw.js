/* global VERSION, FILES */
// Offline support. VERSION and FILES are prepended at build time (see vite.config.js):
// every built file is cached on install, then served from the cache so the app
// starts without a network connection. A new deploy changes VERSION, which
// installs a fresh cache in the background and takes effect on the next launch.

const CACHE = `oh-hell-${VERSION}`
const scope = self.registration.scope
const INDEX = new URL('index.html', scope).href

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(new URL(f, scope).href, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('oh-hell-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return
  // Any page load (including ?live= share links) gets the app shell
  const key = req.mode === 'navigate' ? INDEX : req
  event.respondWith(
    caches.open(CACHE)
      // The cached files are static, so a Vary header must not cause a miss
      .then(cache => cache.match(key, { ignoreVary: true }))
      .then(hit => hit || fetch(req))
  )
})
