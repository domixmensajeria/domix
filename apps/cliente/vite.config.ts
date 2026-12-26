import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { precargarFuentes } from '../../tools/fuentes';
import { VitePWA } from 'vite-plugin-pwa';
import { seoPaginas } from '../../tools/seo-paginas';
import { EXTRAS } from './seo-datos';
import { PAGINAS, SITIO } from './src/paginas';

export default defineConfig({
  envDir: '../..',
  plugins: [
    react(),
    precargarFuentes(),
    seoPaginas(SITIO, PAGINAS, {
      fecha: new Date().toISOString().slice(0, 10),
      extras: EXTRAS,
      pantallas: {
        '/': ['Main'],
        '/servicios': ['Servicios', '/video/servicios.webp'],
        '/pedir': ['Pedir'],
        '/cali': ['CaliViaje', /assets\/carro-.*webp$/],
        '/cali/encomienda': ['CaliEncomienda'],
        '/logistica': ['Logistica', '/video/contenedor-inicio.webp'],
        '/masiva': ['Masiva'],
        '/mandados': ['Pedir'],
        '/mensajeria': ['Pedir'],
        '/seguimiento': ['Seguimiento'],
      },
    }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Domix · Mensajería y Logística',
        short_name: 'Domix',
        description:
          'Domicilios, mensajería, mandados, viajes a Cali y entrega masiva en Buenaventura',
        theme_color: '#0B0B0C',
        background_color: '#0B0B0C',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        id: '/',
        related_applications: [
          { platform: 'webapp', url: 'https://domixmensajeria.com/manifest.webmanifest' },
        ],
        lang: 'es-CO',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        sourcemap: false,
        // El mapa en vectores y el diccionario pesan: se guardan cuando se usan, no al instalar.
        globPatterns: ['**/*.{js,css}', '**/ico-*.webp'],
        globIgnores: ['**/mapaVector-*', '**/en-*.js'],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        importScripts: ['sw-actualiza.js', 'sw-push.js'],
        navigateFallback: null,
        runtimeCaching: [
          {
            // La página siempre se pide al servidor: así nadie abre primero la versión vieja.
            // La copia guardada solo se usa sin internet o si la red tarda más de 3 segundos.
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'domix-pagina',
              networkTimeoutSeconds: 3,
              plugins: [{ cacheKeyWillBeUsed: async () => self.location.origin + '/__pagina' }],
            },
          },
          {
            // Fotos y piezas de la app: la segunda vez abren sin esperar la red.
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin &&
              /\/(assets|intro|portadas|video)\/.*\.(webp|jpg|png|svg|js)$/.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'domix-fotos',
              expiration: { maxEntries: 120, maxAgeSeconds: 2592000 },
              // Si el servidor contesta con la página en lugar de la foto, no se guarda.
              plugins: [
                {
                  cacheWillUpdate: async ({ response }) =>
                    response.status === 200 &&
                    !(response.headers.get('content-type') ?? '').includes('text/html')
                      ? response
                      : null,
                },
              ],
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/mapa/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'domix-mapa-propio',
              expiration: { maxEntries: 700, maxAgeSeconds: 7776000 },
              cacheableResponse: { statuses: [200] },
              // Solo se guarda un cuadro de verdad, nunca una página que llegue en su lugar.
              plugins: [
                {
                  cacheWillUpdate: async ({ response }) =>
                    /protobuf|webp/.test(response.headers.get('content-type') ?? '')
                      ? response
                      : null,
                },
              ],
            },
          },
          {
            // Las teselas se guardan en el teléfono: el mapa abre al instante la segunda vez.
            urlPattern: /\/api\/tiles\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'domix-mapa',
              expiration: { maxEntries: 800, maxAgeSeconds: 604800 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /^https:\/\/(api|supabase)\.domixmensajeria\.com\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /^https:\/\/[^/]*supabase\.co\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/api\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/(auth|rest|storage|functions|realtime)\/v1\/.*/i,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  server: { port: 3001 },
  build: {
    target: 'es2022',
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
            { name: 'iconos', test: /node_modules[\\/]lucide-react[\\/]/ },
            { name: 'comun', test: /packages[\\/](core|api)[\\/]/ },
            { name: 'datos', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
});
