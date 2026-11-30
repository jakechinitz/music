// Keeps the app available offline. Pages are fetched fresh when online and
// served from the cache when not; built assets have hashed names, so a cached
// copy is always the right one.

const CACHE = 'music-v1'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  const fromNetwork = fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone()
      caches.open(CACHE).then((cache) => cache.put(request, copy))
    }
    return response
  })

  const isPage = request.mode === 'navigate'
  event.respondWith(
    isPage
      ? fromNetwork.catch(() => caches.match(request).then((cached) => cached ?? caches.match('./')))
      : caches.match(request).then((cached) => cached ?? fromNetwork),
  )
})
