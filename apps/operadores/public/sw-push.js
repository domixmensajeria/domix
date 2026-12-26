// Avisos con la app cerrada.
self.addEventListener('push', (event) => {
  const d = event.data ? event.data.json() : {};
  // Con la app abierta también suena.
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((t) => t.forEach((c) => c.postMessage({ tipo: 'domix-aviso' }))),
  );
  event.waitUntil(
    self.registration.showNotification(d.titulo || 'Domix', {
      body: d.cuerpo || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: d.tag,
      renotify: Boolean(d.tag),
      vibrate: [200, 80, 200],
      data: { url: d.url || '/' },
    }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => {
      const abierta = tabs[0];
      if (abierta) return abierta.navigate(url.href).then((t) => t && t.focus());
      return self.clients.openWindow(url.href);
    }),
  );
});
