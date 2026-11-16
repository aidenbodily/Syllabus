import assert from 'node:assert/strict';
import test from 'node:test';
import { createSearchService } from '../server/jobs/search.js';

const source = {
  id: 'greenhouse:demo',
  type: 'greenhouse',
  company: 'Example Employer',
  label: 'Demo board',
  url: 'https://example.com/feed',
};
const criteria = { query: 'design', region: 'us', level: 'internship' };
const response = (id = 'old') =>
  Response.json({
    jobs: [
      {
        id,
        title: 'Design Intern',
        location: { name: 'Austin, TX' },
        absolute_url: `https://example.com/jobs/${id}`,
      },
    ],
  });
const nextTurn = () => new Promise((resolve) => setImmediate(resolve));

test('warming downloads feeds without a query and shares the in-flight load with searches', async () => {
  let release;
  let requests = 0;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const search = createSearchService({
    sources: [source],
    fetchImpl: async () => {
      requests++;
      await gate;
      return response();
    },
  });
  assert.equal(typeof search.warm, 'function');
  const warming = search.warm();
  const searching = search(criteria);
  await nextTurn();
  assert.equal(requests, 1);
  release();
  await warming;
  assert.equal((await searching).jobs.length, 1);
  await search.warm();
  assert.equal(requests, 1);
});

test('expired cached jobs return immediately while one background refresh runs', async () => {
  let time = 1000;
  let release;
  let requests = 0;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const search = createSearchService({
    sources: [source],
    now: () => time,
    fetchImpl: async () => {
      requests++;
      if (requests > 1) await gate;
      return response(requests > 1 ? 'new' : 'old');
    },
  });
  await search(criteria);
  time += 3600001;
  try {
    const result = await Promise.race([search(criteria), nextTurn().then(() => null)]);
    assert.ok(result, 'search must not wait for a provider when cached jobs exist');
    assert.equal(result.jobs[0].url, 'https://example.com/jobs/old');
    assert.equal(result.refreshing, true);
    assert.equal(result.sources[0].stale, true);
    const refresh = search.warm();
    release();
    await refresh;
    const fresh = await search(criteria);
    assert.equal(fresh.jobs[0].url, 'https://example.com/jobs/new');
    assert.equal(fresh.sources[0].stale, false);
    assert.equal(fresh.refreshing, false);
    assert.equal(requests, 2);
  } finally {
    release();
  }
});

test('failed refresh preserves dated cached jobs briefly, never indefinitely, and retries cool down', async () => {
  let time = 1000;
  let requests = 0;
  const search = createSearchService({
    sources: [source],
    now: () => time,
    fetchImpl: async () => (++requests === 1 ? response() : new Response('', { status: 503 })),
  });
  await search(criteria);
  time += 3600001;
  assert.equal(typeof search.warm, 'function');
  await search.warm();
  const cached = await search(criteria);
  assert.equal(cached.jobs.length, 1);
  assert.equal(cached.sources[0].stale, true);
  assert.equal(cached.sources[0].refreshFailed, true);
  await search.warm();
  // One failed attempt plus its immediate retry, then the cooldown holds.
  assert.equal(requests, 3);
  time += 86400000;
  await search.warm();
  const expired = await search(criteria);
  assert.equal(expired.jobs.length, 0);
  assert.equal(expired.sources[0].status, 'unavailable');
});

test('warm requests return without waiting and reject user-controlled sources before warming', async () => {
  const { createJobsHandler } = await import('../server/jobs/http.js');
  let warms = 0;
  const search = Object.assign(
    async () => {
      throw new Error('search should not run');
    },
    {
      warm: () => {
        warms++;
        return new Promise(() => {});
      },
    },
  );
  const handler = createJobsHandler(search);
  const invoke = async (url) => {
    const result = {};
    await handler(
      { url, method: 'POST', socket: { remoteAddress: '127.0.0.1' } },
      {
        setHeader() {},
        writeHead(status) {
          result.status = status;
        },
        end(body) {
          result.body = body.startsWith('{') ? JSON.parse(body) : body;
        },
      },
    );
    return result;
  };
  assert.equal((await invoke('/api/jobs/warm?url=http://localhost')).status, 400);
  assert.equal(warms, 0);
  const result = await Promise.race([invoke('/api/jobs/warm'), nextTurn().then(() => null)]);
  assert.equal(result?.status, 202);
  assert.equal(warms, 1);
});

test('warm and multiple searches share a refresh capped at fifteen provider workers plus the Himalayas lane', async () => {
  let release;
  let active = 0;
  let peak = 0;
  let requests = 0;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const sources = [
    ...Array.from({ length: 18 }, (_, i) => ({
      ...source,
      id: `demo:${i}`,
      url: `https://example.com/${i}`,
    })),
    // Two Himalayas feeds start immediately but share one request lane.
    ...[0, 1].map((i) => ({
      ...source,
      id: `himalayas:${i}`,
      type: 'himalayas',
      url: `https://himalayas.app/jobs/api/search?country=US&page=1&q=${i}`,
    })),
  ];
  const search = createSearchService({
    sources,
    fetchImpl: async () => {
      requests++;
      active++;
      peak = Math.max(peak, active);
      await gate;
      active--;
      return response(String(requests));
    },
  });
  const warming = search.warm();
  const pending = [search(criteria), search(criteria)];
  await nextTurn();
  assert.equal(active, 16);
  release();
  await Promise.all([warming, ...pending]);
  assert.equal(peak, 16);
  assert.equal(requests, 20);
});

test('a cold search returns fast feeds without waiting for slow ones', async () => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const search = createSearchService({
    coldWaitMs: 20,
    sources: [source, { ...source, id: 'greenhouse:slow', url: 'https://example.com/slow' }],
    fetchImpl: async (url) => {
      if (url.endsWith('/slow')) await gate;
      return response(url.endsWith('/slow') ? 'slow' : 'fast');
    },
  });
  const result = await search(criteria);
  assert.equal(result.refreshing, true);
  assert.deepEqual(
    result.jobs.map((job) => job.url),
    ['https://example.com/jobs/fast'],
  );
  assert.deepEqual(
    result.sources.map((s) => s.status),
    ['ok', 'loading'],
  );
  release();
  await search.warm();
  assert.equal((await search(criteria)).jobs.length, 2);
});

test('a feed that fails once is retried immediately within the same refresh', async () => {
  let requests = 0;
  const search = createSearchService({
    sources: [source],
    fetchImpl: async () => (++requests === 1 ? new Response('', { status: 503 }) : response()),
  });
  const result = await search(criteria);
  assert.equal(requests, 2);
  assert.equal(result.sources[0].status, 'ok');
  assert.equal(result.jobs.length, 1);
});

test('a search downloads the sources that list its field before others', async () => {
  const order = [];
  const sources = [
    ...Array.from({ length: 20 }, (_, i) => ({
      ...source,
      id: `demo:${i}`,
      url: `https://example.com/${i}`,
    })),
    ...[0, 1, 2].map((i) => ({
      ...source,
      id: `himalayas:${i}`,
      type: 'himalayas',
      url: `https://himalayas.app/jobs/api/search?country=US&page=1&q=${i}`,
    })),
  ];
  const run = (query, hints) => {
    order.length = 0;
    const search = createSearchService({
      sources,
      hints,
      coldWaitMs: 0,
      fetchImpl: async (url) => {
        order.push(url);
        return url.includes('himalayas') ? Response.json({ jobs: [] }) : response(url);
      },
    });
    return search({ ...criteria, query }).then(() => search.warm());
  };
  const hints = { 'demo:19': { socialwork: 4 }, 'himalayas:2': { socialwork: 1 } };
  await run('social work', hints);
  // Fifteen workers start at once, so the last registry entry must be among them.
  assert.ok(order.slice(0, 15).includes('https://example.com/19'));
  assert.equal(
    order.find((url) => url.includes('himalayas')),
    sources[22].url,
  );
  await run('python', hints);
  assert.ok(!order.slice(0, 15).includes('https://example.com/19'));
  assert.equal(
    order.find((url) => url.includes('himalayas')),
    sources[20].url,
  );
});

test('source hints only reference registered sources and field counts', async () => {
  const { DEFAULT_SOURCES } = await import('../server/jobs/sources.js');
  const { default: hints } = await import('../server/jobs/sourceHints.json', {
    with: { type: 'json' },
  });
  const ids = new Set(DEFAULT_SOURCES.map((s) => s.id));
  for (const [id, counts] of Object.entries(hints)) {
    assert.ok(ids.has(id), id);
    for (const count of Object.values(counts)) assert.ok(Number.isInteger(count) && count > 0);
  }
});
