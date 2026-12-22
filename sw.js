// Network-first: najnowsza wersja, gdy jest internet; offline albo gdy serwer nie odpowie w 2,5 s – ostatnia zapisana
const C = 'planer-v10';
const CORE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const nav = e.request.mode === 'navigate';
  const saved = () => caches.match(e.request).then(r => r || (nav ? caches.match('/') : undefined));
  const net = fetch(e.request).then(async r => {
    // do pamięci tylko poprawne odpowiedzi – błąd serwera nie nadpisze działającej kopii offline
    if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }
    // serwer ma chwilową awarię – pokaż ostatnią działającą wersję aplikacji
    return (r.status >= 500 && nav && await saved()) || r;
  });
  e.waitUntil(net.catch(() => {})); // spóźniona odpowiedź i tak odświeży zapisaną wersję
  const slow = new Promise(r => setTimeout(r, 2500)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || Response.error())));
});
