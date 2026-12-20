// Affiche les notifications, même quand le site est fermé
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let m = { titre: 'ArtizPro', corps: '', url: 'index.html' };
  try { m = { ...m, ...e.data.json() }; } catch {}
  e.waitUntil(self.registration.showNotification(m.titre, {
    body: m.corps, icon: 'images/icone-192.png', badge: 'images/badge-96.png', vibrate: [200, 100, 200], data: { url: m.url },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // Seules les pages du site s'ouvrent
  const url = new URL(e.notification.data?.url || 'index.html', self.registration.scope);
  if (url.origin === self.location.origin) e.waitUntil(self.clients.openWindow(url.href));
});
