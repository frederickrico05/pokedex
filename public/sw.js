// Offline support: pages and feeds try the network first; hashed assets and artwork are served from cache.
const CACHE = 'dex-v1'
const DATA = 'https://raw.githubusercontent.com/'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()),
))

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  // Never cache accounts, CAPTCHA or anything that isn't a plain read.
  const ours = url.origin === self.location.origin
  if (request.method !== 'GET' || (!ours && !url.href.startsWith(DATA))) return

  const save = (res) => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone()
      caches.open(CACHE).then((c) => c.put(request, copy))
    }
    return res
  }
  const fixed = url.pathname.startsWith('/assets/') || url.pathname.includes('/sprites/')
  e.respondWith(
    fixed
      ? caches.match(request).then((hit) => hit ?? fetch(request).then(save))
      : fetch(request).then(save).catch(() =>
          caches.match(request).then((hit) => hit ?? (request.mode === 'navigate' ? caches.match('/') : Response.error()))),
  )
})
