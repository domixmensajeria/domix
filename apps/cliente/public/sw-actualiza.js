// Cuando llega una versión nueva, recarga las pestañas que seguían mostrando la anterior.
let esActualizacion = false;
self.addEventListener('install', () => {
  esActualizacion = Boolean(self.registration.active);
});
self.addEventListener('activate', (event) => {
  if (!esActualizacion) return;
  event.waitUntil(
    self.clients
      .claim()
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((tabs) => {
        // No se interrumpe un pago en curso.
        tabs
          .filter((t) => !new URL(t.url).pathname.startsWith('/pedir/pago'))
          .forEach((t) => t.navigate(t.url).catch(() => undefined));
      }),
  );
});
