import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  envDir: '../..',
  plugins: [react()],
  server: { port: 3000 },
  build: { target: 'es2022', sourcemap: true },
});
