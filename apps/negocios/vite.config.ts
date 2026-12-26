import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { precargarFuentes } from '../../tools/fuentes';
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
      pantallas: Object.fromEntries(
        Object.keys(PAGINAS).map((r) => [
          r,
          r === '/'
            ? ['Landing', /assets\/5899e530.*webp$/]
            : r === '/empresas'
              ? ['Empresas']
              : r.startsWith('/blog')
                ? ['Blog']
                : ['Trabaja'],
        ]),
      ),
    }),
  ],
  server: { port: 3003 },
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          return undefined;
        },
      },
    },
  },
});
