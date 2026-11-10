// Rebuilds sourceHints.json: per source, how many US student postings matched each
// field. Search uses it only to decide which feeds to download first; stale hints
// change speed, never results. Run with `npm run jobs:hints` after editing sources.
import { readFileSync, writeFileSync } from 'node:fs';
import { DEFAULT_SOURCES, fetchSource } from './sources.js';
import { limitedFetch } from './postingDetails.js';
import { isUSLocation } from './location.js';
import { classifyLevel, jobFields } from './search.js';

const file = new URL('./sourceHints.json', import.meta.url);
// A source that is unavailable during this run keeps its previous hints.
const previous = JSON.parse(readFileSync(file, 'utf8'));
const upstream = limitedFetch(fetch, 16);
const hints = {};
const failed = [];
async function index(source) {
  try {
    const { jobs } = await fetchSource(source, upstream).catch(() => fetchSource(source, upstream));
    const counts = {};
    for (const job of jobs) {
      if (!isUSLocation(job)) continue;
      if (classifyLevel(job.title, job.employmentType, job.experienceLevel) === 'experienced')
        continue;
      for (const token of jobFields(job)) counts[token] = (counts[token] || 0) + 1;
    }
    if (Object.keys(counts).length) hints[source.id] = counts;
  } catch {
    failed.push(source.id);
    if (previous[source.id]) hints[source.id] = previous[source.id];
  }
}
const lane = DEFAULT_SOURCES.filter((source) => source.type === 'himalayas');
const pool = DEFAULT_SOURCES.filter((source) => source.type !== 'himalayas');
await Promise.all([
  (async () => {
    for (const source of lane) await index(source);
  })(),
  ...Array.from({ length: 15 }, async () => {
    while (pool.length) await index(pool.shift());
  }),
]);
const sorted = Object.fromEntries(
  Object.keys(hints)
    .sort()
    .map((id) => [id, Object.fromEntries(Object.entries(hints[id]).sort())]),
);
writeFileSync(file, `${JSON.stringify(sorted)}\n`);
console.log(
  `Indexed ${Object.keys(sorted).length} of ${DEFAULT_SOURCES.length} sources.` +
    (failed.length ? ` Unavailable, previous hints kept: ${failed.join(', ')}` : ''),
);
