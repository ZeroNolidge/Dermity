// Pages: network first, so updates arrive. Pictures and hashed assets: cache first, so practice works offline.
const CACHE = 'dermity-3'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/__/')) return
  const save = r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put(e.request, c))) } return r }
  if (/\/(img|assets)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(save)))
  else e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(save).catch(() => caches.match(e.request).then(h => h || caches.match('./'))))
})
