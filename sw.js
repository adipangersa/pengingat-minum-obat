const CACHE = 'obat-mood-v7';
const SHELL = ['./', 'index.html', 'app.js', 'obat-data.js', 'pesan.js', 'native.js', 'style.css', 'manifest.webmanifest', 'icons/icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./')))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const keys = (e.notification.data && e.notification.data.keys) || [];
  if (e.action === 'snooze') return;
  const take = e.action === 'taken' ? keys.join(',') : '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    if (list.length) {
      const c = list[0];
      if (take) c.postMessage({ type: 'take', keys });
      return c.focus();
    }
    return self.clients.openWindow('./' + (take ? '?take=' + encodeURIComponent(take) : ''));
  }));
});
