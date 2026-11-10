import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveConfig } from 'vite';

test('main and demo can optimize the lazy PDF reader without overwriting each other', async () => {
  const main = await resolveConfig({ configFile: 'vite.config.js', logLevel: 'silent' }, 'serve');
  const demo = await resolveConfig(
    { configFile: 'demos/vite.config.js', logLevel: 'silent' },
    'serve',
  );
  assert.notEqual(
    main.cacheDir,
    demo.cacheDir,
    'Concurrent servers must not share optimized dependency files.',
  );
  for (const config of [main, demo]) {
    assert.ok(
      config.optimizeDeps.include.includes('pdfjs-dist/build/pdf.mjs'),
      'PDF import must be optimized before the first upload.',
    );
    assert.ok(
      config.optimizeDeps.include.includes('mammoth'),
      'DOCX worker dependencies must be optimized before an upload can trigger a reload.',
    );
  }
});
