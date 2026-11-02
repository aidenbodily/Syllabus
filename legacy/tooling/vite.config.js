import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite serves the app during development and bundles it for deployment.
export default defineConfig({
  // The team’s plain HTML pages live in src/pages, so that folder is the
  // browser root during development and deployment.
  root: 'src/pages',
  publicDir: '../../public',
  plugins: [react()],
  build: {
    rollupOptions: {
      // Keep the three visible pages as separate, ordinary HTML entry points.
      input: {
        home: fileURLToPath(new URL('./src/pages/index.html', import.meta.url)),
        tracker: fileURLToPath(new URL('./src/pages/tracker.html', import.meta.url)),
        recommendations: fileURLToPath(new URL('./src/pages/recommendations.html', import.meta.url)),
      },
    },
  },
});
