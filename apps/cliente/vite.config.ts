import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  envDir: '../..',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Domix · Mensajería y Logística',
        short_name: 'Domix',
        description:
          'Domicilios, mensajería, mandados, viajes a Cali y entrega masiva en Buenaventura',
        theme_color: '#F7F5F1',
        background_color: '#F7F5F1',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'es-CO',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        sourcemap: false,
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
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
  build: { target: 'es2022', sourcemap: true },
});
