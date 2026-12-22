// Erst Netz, dann Zwischenspeicher: Updates kommen sofort an, offline läuft die letzte Version gegen Bots.
const C = 'bolzwerk-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('bolzwerk-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(C).then(q => q.put(u.pathname, c)); } return r; }).catch(() => caches.match(u.pathname).then(r => r || Response.error())));
});
