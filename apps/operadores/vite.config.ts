import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { seoPaginas } from '../../tools/seo-paginas';
import { PAGINAS, SITIO } from './src/paginas';

export default defineConfig({
  envDir: '../..',
  plugins: [
    react(),
    seoPaginas(SITIO, PAGINAS),
    VitePWA({
      registerType: 'autoUpdate',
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
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        importScripts: ['sw-actualiza.js', 'sw-push.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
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
  build: { target: 'es2022', sourcemap: true },
});
