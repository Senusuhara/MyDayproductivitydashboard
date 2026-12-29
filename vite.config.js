import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pwaPlugin from './scripts/pwa-plugin.mjs';

// `base: './'` makes the built site work from any sub-path,
// e.g. https://<user>.github.io/<repo>/ on GitHub Pages.
export default defineConfig({
  plugins: [react(), pwaPlugin()],
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          antd: ['antd', '@ant-design/icons'],
          charts: ['recharts'],
        },
      },
    },
  },
});
