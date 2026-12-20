/* Hält den PAX-Planer offline verfügbar. Die Seite kommt zuerst frisch vom
   Server, ohne Netz (oder nach 3 s) aus dem Cache. Änderungen an index.html
   brauchen deshalb keine neue Nummer, geänderte Icons oder Dateilisten schon. */
const CACHE = 'pax-planer-v1';
const ASSETS = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  /* Nur eigene alte Caches löschen: Alle Apps der Domain teilen sich den Speicher. */
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pax-planer-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function page() {
  const c = await caches.open(CACHE);
  const net = fetch('./', { cache: 'no-cache' }).then(async (r) => { if (r.ok && !r.redirected) await c.put('./', r.clone()); return r; });
  const old = await c.match('./');
  if (!old) return net;
  const late = new Promise((ok) => { setTimeout(ok, 3000, old); });
  return Promise.race([net.then((r) => (r.ok ? r : old), () => old), late]);
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), own = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== own.origin || !url.pathname.startsWith(own.pathname)) return;
  if (e.request.mode === 'navigate') e.respondWith(page());
  else e.respondWith(caches.open(CACHE).then((c) => c.match(e.request)).then((hit) => hit || fetch(e.request)));
});
