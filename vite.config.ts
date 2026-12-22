import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The API is always on the page's own origin (/api/v1): Traefik serves both in the containers, and
// this proxy does it in development. So there is no API address to configure and no CORS.
const api = process.env.API_ORIGIN ?? 'http://localhost';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': new URL('./src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') },
  },
  server: { port: 5174, proxy: { '/api': { target: api, changeOrigin: true } } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
