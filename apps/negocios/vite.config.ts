import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { precargarFuentes } from '../../tools/fuentes';

export default defineConfig({
  envDir: '../..',
  plugins: [react(), precargarFuentes('Landing', /assets\/5899e530.*webp$/)],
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
