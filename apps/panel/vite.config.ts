import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { precargarFuentes } from '../../tools/fuentes';
import { seoPaginas } from '../../tools/seo-paginas';
import { PAGINAS, SITIO } from './src/paginas';

export default defineConfig({
  envDir: '../..',
  plugins: [react(), precargarFuentes(), seoPaginas(SITIO, PAGINAS)],
  server: { port: 3000 },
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
