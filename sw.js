// Copie locale d'abord, mise à jour derrière. Les affiches et résumés passent sans être touchés.
const C = 'dejavu-34', F = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Polices : gardées une fois téléchargées.
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })));
    return;
  }
  if (u.origin !== location.origin) return;
  // Copie locale d'abord, pour ouvrir tout de suite même sans réseau. La version en ligne est vérifiée derrière.
  const key = e.request.mode === 'navigate' ? 'index.html' : e.request, page = e.request.mode === 'navigate';
  e.respondWith(caches.open(C).then(async c => {
    const m = await c.match(key, { ignoreSearch: true });
    const net = () => fetch(page ? 'index.html' : e.request.url, { cache: 'no-cache' }).then(async r => {
      if (!r.ok) return r;
      const id = x => x && (x.headers.get('etag') || x.headers.get('last-modified')), neuf = m && id(m) && id(r) && id(m) !== id(r);
      await c.put(key, r.clone());
      if (page && neuf) (await self.clients.matchAll()).forEach(k => k.postMessage('maj'));
      return r;
    });
    if (m) { e.waitUntil(net().catch(() => {})); return m; }
    return net();
  }));
});
