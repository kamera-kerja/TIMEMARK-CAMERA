// Ambil versi terbaru saat online. Kalau sinyal lemot lebih dari 2,5 detik atau offline, pakai salinan tersimpan.
const C = 'fotokerja-app-v10';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fotokerja-app-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const asal = new URL(e.request.url);
  // Huruf dari Google disimpan sekali supaya watermark tetap sama saat offline.
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(asal.hostname)) {
    e.respondWith(caches.open('fotokerja-font-v1').then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (e.request.method !== 'GET' || asal.origin !== location.origin) return;
  const net = fetch(e.request).then(r => {
    if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); }
    return r;
  });
  const simpanan = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(Promise.race([net, new Promise(ok => setTimeout(ok, 2500))])
    .then(async r => r || await simpanan() || net)
    .catch(async () => await simpanan() || Response.error()));
  e.waitUntil(net.catch(() => {}));
});
