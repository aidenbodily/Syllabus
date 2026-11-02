import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

test('archived HTML pages retain working relative styles, images, scripts, and navigation', () => {
  for (const name of ['index', 'tracker', 'recommendations', 'syllabus-design-doc']) {
    const file = resolve('legacy/src/pages', `${name}.html`);
    const html = readFileSync(file, 'utf8');
    for (const [, value] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (value.startsWith('#') || /^[a-z]+:/i.test(value)) continue;
      assert.ok(
        existsSync(resolve(dirname(file), value)),
        `${name}.html has a missing reference: ${value}`,
      );
    }
  }
});
