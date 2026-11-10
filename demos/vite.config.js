import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { jobsApiPlugin } from '../server/jobs/vite.js';

// The demo renders the app's own screens with in-memory sample data. It shares
// the app's public assets and never loads browser storage or Firebase.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.vite/demo', import.meta.url)),
  optimizeDeps: { include: ['pdfjs-dist/build/pdf.mjs', 'mammoth'] },
  publicDir: fileURLToPath(new URL('../public', import.meta.url)),
  plugins: [react(), tailwindcss(), jobsApiPlugin()],
  server: { port: 5175, strictPort: true },
  preview: { port: 4175, strictPort: true },
  build: { outDir: '../dist/demos', emptyOutDir: true },
});
