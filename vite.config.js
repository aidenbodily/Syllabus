import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { jobsApiPlugin } from './server/jobs/vite.js';

// index.html mounts the React app; Tailwind is compiled by the Vite plugin.
export default defineConfig({
  // Main and demo run concurrently; their dependency hashes must stay separate.
  cacheDir: 'node_modules/.vite/main',
  optimizeDeps: { include: ['pdfjs-dist/build/pdf.mjs', 'mammoth'] },
  plugins: [react(), tailwindcss(), jobsApiPlugin()],
  server: { port: 5174, strictPort: true },
  build: { outDir: 'dist' },
});
