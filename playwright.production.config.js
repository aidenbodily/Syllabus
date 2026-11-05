import { defineConfig } from '@playwright/test';

// Run a small end-to-end check against Vite's compiled output. These checks
// catch asset and entry-point problems that the development server can hide.
export default defineConfig({
  testDir: './tests/production',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4174',
    browserName: 'chromium',
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
    timeout: 30000,
  },
});
