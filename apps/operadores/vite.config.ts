import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { precargarFuentes } from '../../tools/fuentes';
import { VitePWA } from 'vite-plugin-pwa';
import { seoPaginas } from '../../tools/seo-paginas';
import { PAGINAS, SITIO } from './src/paginas';

export default defineConfig({
  envDir: '../..',
  plugins: [
    react(),
    precargarFuentes(),
    seoPaginas(SITIO, PAGINAS, {
      fecha: new Date().toISOString().slice(0, 10),
      extras: {
        '/': { miga: 'Domix Conductores' },
        '/registro': { miga: 'Trabaja con Domix' },
        '/registro/empresa': { miga: 'Registrar mi empresa' },
      },
      pantallas: {
        '/': ['RepAcceso', '/video/conductor.webp'],
        '/registro': ['RepRegistro'],
        '/registro/empresa': ['EmpresaRegistro'],
      },
    }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Domix Conductores',
        short_name: 'Domix Pro',
        description: 'Cabina de repartidores y rutas Placa Blanca Buenaventura ⇄ Cali',
        theme_color: '#0B0B0C',
        background_color: '#0B0B0C',
        display: 'standalone',
        start_url: '/',
        scope: '/',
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
        globPatterns: ['**/*.{js,css}'],
        globIgnores: ['**/mapaVector-*'],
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
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/mapa/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'domix-mapa-propio',
              expiration: { maxEntries: 900, maxAgeSeconds: 7776000 },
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
  server: { port: 3002 },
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
