/* This file is compiled with the public build only. User records never enter the cache. */
const files = ["assets/Archive-DFsDJIxO.js","assets/Checklists-DeEF07tl.js","assets/Consents-C-2qlPNL.js","assets/Learn-l8nSFe8d.js","assets/Live-D2fceCok.js","assets/People-BJOfxseM.js","assets/Post-gfRdOW8l.js","assets/Questions-CmfFk8Nk.js","assets/Responses-BiqPvPNZ.js","assets/Roboto-Medium-bdp9TIPi.ttf","assets/Roboto-Regular-BK62Y--f.ttf","assets/Scripts-CwQpPP6w.js","assets/Session-XShI_cyH.js","assets/Settings-DEo05QB_.js","assets/Shoot-DWhNvsCc.js","assets/arrow-up-fYPlmLn4.js","assets/bundle-B9um1LDt.js","assets/cormorant-garamond-cyrillic-ext-wght-italic-BDYX9epo.woff2","assets/cormorant-garamond-cyrillic-ext-wght-normal-NFjMWNDz.woff2","assets/cormorant-garamond-cyrillic-wght-italic-Cl1sUfY_.woff2","assets/cormorant-garamond-cyrillic-wght-normal-kmZ2-9TG.woff2","assets/cormorant-garamond-extra-wght-italic-tml5gJT4.woff2","assets/cormorant-garamond-extra-wght-normal-D5YtIoCQ.woff2","assets/cormorant-garamond-latin-ext-wght-italic-BMPGftdW.woff2","assets/cormorant-garamond-latin-ext-wght-normal-CmA9x0_F.woff2","assets/cormorant-garamond-latin-wght-italic-DhNJdxa4.woff2","assets/cormorant-garamond-latin-wght-normal-zCNMvjsA.woff2","assets/cormorant-garamond-vietnamese-wght-italic-BKkqgBZf.woff2","assets/cormorant-garamond-vietnamese-wght-normal-C-_LVBiv.woff2","assets/cut-DGnonx2U.js","assets/family-DeoZ5BmA.js","assets/ibm-plex-mono-cyrillic-400-normal-Dr9Flf8X.woff2","assets/ibm-plex-mono-latin-400-normal-DTeCSTVy.woff2","assets/index-43Yu30Nj.js","assets/live-C0_XeKJT.js","assets/lora-cyrillic-ext-wght-normal-CZ8wXWH3.woff2","assets/lora-cyrillic-wght-normal-DRKzfQ0F.woff2","assets/lora-extra-wght-normal-DLTEp5oV.woff2","assets/lora-latin-ext-wght-normal-1_U2WyVj.woff2","assets/lora-latin-wght-normal-DT495e1J.woff2","assets/lora-math-wght-normal-CDrZkDfa.woff2","assets/lora-symbols-wght-normal-IreRqnbK.woff2","assets/lora-vietnamese-wght-normal-ineKy9SB.woff2","assets/manrope-cyrillic-ext-wght-normal-5wSNVURq.woff2","assets/manrope-cyrillic-wght-normal-CxyjsQmI.woff2","assets/manrope-extra-wght-normal-3zZWPSWo.woff2","assets/manrope-greek-wght-normal-v5EedjdI.woff2","assets/manrope-latin-ext-wght-normal-pZew50i2.woff2","assets/manrope-latin-wght-normal-DJf-PKTH.woff2","assets/manrope-vietnamese-wght-normal-DbIfQeFN.woff2","assets/pdf-BEEK0HPf.js","assets/rooms-CGkzLtUf.js","assets/shield-check-BhG5Mo1n.js","assets/style-DVFl_GXT.css","frames/camera.webp","frames/cover.webp","frames/edit.webp","frames/listen.webp","frames/photo.webp","frames/portrait.webp","frames/run.webp","icons/apple.png","icons/icon-192.png","icons/icon-512.png","icons/mark.svg","icons/maskable.png","index.html","licenses/cormorant-garamond.txt","licenses/dependencies.md","licenses/ibm-plex-mono.txt","licenses/lora.txt","licenses/manrope.txt","licenses/pdfmake.txt","licenses/roboto.txt","manifest.webmanifest"]
const prefix = 'poka-my-zdes::shell::'
const name = prefix + 'a4c911fa916fd92b'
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
