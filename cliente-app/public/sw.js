/* Service worker de Domix — v4 Ultra-fast
   Precachea las 4 vistas principales, iconos de vehículos, mapa y estilos.
   Páginas y activos estáticos cargan a 0ms directo de caché.
   Los datos de Supabase y endpoints dinámicos NUNCA se cachean.
*/
const CACHE = 'domix-cliente-v4';
const BASICOS = [
  '/',
  '/servicios',
  '/pedidos',
  '/cuenta',
  '/manifest.json',
  '/icons/icon-192.png',
  '/assets/svc-carro.webp',
  '/assets/svc-envio.webp',
  '/assets/svc-hora.webp',
  '/assets/svc-moto.webp',
  '/assets/svc-reserva.webp',
  '/assets/domix-logo-dark-sm.webp',
  '/vendor/leaflet/leaflet.css',
  '/vendor/leaflet/leaflet.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(BASICOS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Datos en vivo de Supabase o APIs dinámicas: directo a la red
  if (url.hostname.endsWith('supabase.co') || url.pathname.startsWith('/api/')) return;

  const externo = url.origin !== self.location.origin;

  // Navegación: stale-while-revalidate con caché instantánea
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match(req).then((guardado) => {
        const red = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copia = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copia));
            }
            return res;
          })
          .catch(() => guardado || caches.match('/'));
        return guardado || red;
      })
    );
    return;
  }

  // Activos estáticos: caché primero para velocidad inmediata, refresco en background
  e.respondWith(
    caches.match(req).then((guardado) => {
      const red = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && (res.type === 'basic' || externo)) {
            const copia = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return res;
        })
        .catch(() => guardado);
      return guardado || red;
    })
  );
});
