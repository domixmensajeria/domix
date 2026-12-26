// Cuando llega una versión nueva, cambia las pestañas que seguían mostrando la anterior.
let esActualizacion = false;
self.addEventListener('install', () => {
  esActualizacion = Boolean(self.registration.active);
});

// Pantallas donde no hay nada escrito que se pueda perder al recargar.
const TRANQUILAS = ['/', '/home', '/cali', '/ganancias', '/cuenta', '/cali/liquidacion'];

/** Las páginas al día contestan; las de una versión vieja se quedan calladas. */
const alDia = (tab) =>
  new Promise((listo) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = () => listo(true);
    tab.postMessage('domix-version', [canal.port2]);
    setTimeout(() => listo(false), 1500);
  });

self.addEventListener('activate', (event) => {
  if (!esActualizacion) return;
  event.waitUntil(
    self.clients
      .claim()
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((tabs) =>
        Promise.all(
          tabs.map(async (t) => {
            if (await alDia(t)) return;
            const oculta = t.visibilityState !== 'visible';
            if (oculta || TRANQUILAS.includes(new URL(t.url).pathname))
              // Sin esperar: la recarga necesita que esta versión termine de activarse.
              void t.navigate(t.url).catch(() => undefined);
          }),
        ),
      ),
  );
});
