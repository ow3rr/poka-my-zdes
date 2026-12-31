/* This file is compiled with the public build only. User records never enter the cache. */
const files = __SHELL__
const prefix = 'poka-my-zdes::shell::'
const name = prefix + '__VERSION__'
const base = self.registration.scope
const targets = files.map((file) => new URL(file, base).href)
const index = new URL('index.html', base).href
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name)
      try {
        await cache.addAll(
          targets.map(
            (url) =>
              new Request(url, { cache: 'reload', credentials: 'omit', referrerPolicy: 'no-referrer' }),
          ),
        )
      } catch (error) {
        await caches.delete(name)
        throw error
      }
    })(),
  )
})
self.addEventListener('message', (e) => {
  if (e.data === 'ACTIVATE') e.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(base)) return
  const dest = request.mode === 'navigate' ? index : request.url
  if (!targets.includes(dest)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(name)
      const hit = await cache.match(dest)
      if (hit) return hit
      return fetch(request)
    })(),
  )
})
