import { plainText } from './sources.js';

const boardName = /^[a-z0-9_-]{1,100}$/i;
function allowedUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443'))
    throw new Error('Unsupported posting URL.');
  const hosts = [
    'go.vansh.nyc',
    'jobs.smartrecruiters.com',
    'boards.greenhouse.io',
    'job-boards.greenhouse.io',
    'jobs.lever.co',
    'jobs.eu.lever.co',
    'jobs.ashbyhq.com',
  ];
  const publicHost =
    hosts.includes(url.hostname) ||
    /^[a-z0-9-]+\.wd\d+\.myworkdayjobs\.com$/.test(url.hostname) ||
    /^[a-z0-9-]+\.myworkdaysite\.com$/.test(url.hostname) ||
    /^[a-z0-9-]+\.fa\.(?:[a-z0-9-]+\.)?oraclecloud\.com$/.test(url.hostname) ||
    /^[a-z0-9-]+\.icims\.com$/.test(url.hostname) ||
    url.hostname === 'jobs.jobvite.com';
  if (!publicHost) throw new Error('Unsupported posting host.');
  return url;
}
async function bodyText(response, max) {
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error('Posting unavailable.');
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        await reader.cancel();
        throw new Error('Posting too large.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString('utf8');
}

// This limiter is shared by feeds and detail reads within one search service.
export function limitedFetch(fetchImpl, limit = 16) {
  let active = 0;
  const queue = [];
  async function run(entry) {
    active++;
    let released = false;
    let abort = null;
    const release = () => {
      if (released) return;
      released = true;
      if (abort) entry.options.signal?.removeEventListener('abort', abort);
      active--;
      const next = queue.shift();
      if (next) void run(next);
    };
    try {
      entry.options.signal?.throwIfAborted();
      const response = await fetchImpl(entry.url, entry.options);
      if (!response.body) {
        entry.resolve(response);
        release();
        return;
      }
      const reader = response.body.getReader();
      let stream;
      // Some upstream bodies stall without erroring when the request times out,
      // so a timeout must fail the reader here or that feed never finishes.
      abort = () => {
        try {
          stream.error(entry.options.signal.reason);
        } catch {}
        reader.cancel().catch(() => {});
        release();
      };
      const body = new ReadableStream({
        start(controller) {
          stream = controller;
        },
        async pull(controller) {
          try {
            const { value, done } = await reader.read();
            if (done) {
              controller.close();
              release();
            } else controller.enqueue(value);
          } catch (error) {
            controller.error(error);
            release();
          }
        },
        async cancel(reason) {
          try {
            await reader.cancel(reason);
          } finally {
            release();
          }
        },
      });
      if (entry.options.signal?.aborted) abort();
      else entry.options.signal?.addEventListener('abort', abort, { once: true });
      entry.resolve(
        new Response(body, {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        }),
      );
    } catch (error) {
      entry.reject(error);
      release();
    }
  }
  return (url, options = {}) =>
    new Promise((resolve, reject) => {
      const entry = { url, options, resolve, reject };
      if (active < limit) void run(entry);
      else queue.push(entry);
    });
}

export async function fetchPostingDetails(job, fetchImpl = fetch) {
  let url;
  try {
    url = allowedUrl(job.url);
  } catch {
    return null;
  }
  const signal = AbortSignal.timeout(12000);
  const options = {
    signal,
    redirect: 'manual',
    headers: {
      Accept: 'application/json, text/html;q=0.9',
      'User-Agent': 'SyllabusJobDiscovery/1.0',
    },
  };
  for (let hop = 0; url.hostname === 'go.vansh.nyc'; hop++) {
    if (hop >= 3 || !/^\/[a-z0-9]{1,20}$/i.test(url.pathname))
      throw new Error('Unsupported short link.');
    const response = await fetchImpl(url.href, options);
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (response.status < 300 || response.status >= 400 || !location)
      throw new Error('Short link unavailable.');
    url = allowedUrl(new URL(location, url).href);
  }
  const parts = url.pathname.split('/').filter(Boolean);
  let api;
  let kind;
  let id;
  if (
    ['boards.greenhouse.io', 'job-boards.greenhouse.io'].includes(url.hostname) &&
    boardName.test(parts[0] || '') &&
    parts[1] === 'jobs' &&
    /^\d{1,24}$/.test(parts[2] || '')
  ) {
    api = `https://boards-api.greenhouse.io/v1/boards/${parts[0]}/jobs/${parts[2]}`;
    kind = 'greenhouse';
  } else if (
    url.hostname === 'jobs.smartrecruiters.com' &&
    boardName.test(parts[0] || '') &&
    /^(\d{1,24})(?:-|$)/.test(parts[1] || '')
  ) {
    id = parts[1].match(/^(\d+)/)[1];
    api = `https://api.smartrecruiters.com/v1/companies/${parts[0]}/postings/${id}`;
    kind = 'smartrecruiters';
  } else if (
    ['jobs.lever.co', 'jobs.eu.lever.co'].includes(url.hostname) &&
    boardName.test(parts[0] || '') &&
    /^[a-f0-9-]{36}$/i.test(parts[1] || '')
  ) {
    api = `https://${url.hostname === 'jobs.eu.lever.co' ? 'api.eu.lever.co' : 'api.lever.co'}/v0/postings/${parts[0]}/${parts[1]}?mode=json`;
    kind = 'lever';
  } else if (
    url.hostname === 'jobs.ashbyhq.com' &&
    boardName.test(parts[0] || '') &&
    /^[a-f0-9-]{36}$/i.test(parts[1] || '')
  ) {
    api = `https://api.ashbyhq.com/posting-api/job-board/${parts[0]}`;
    id = parts[1];
    kind = 'ashby';
  }
  let description;
  if (api) {
    const response = await fetchImpl(api, options);
    const data = JSON.parse(await bodyText(response, 16 * 1024 * 1024));
    if (kind === 'greenhouse') description = data.content;
    if (kind === 'smartrecruiters') {
      if (data.active === false || (data.visibility && data.visibility !== 'PUBLIC')) return null;
      description = Object.values(data.jobAd?.sections || {})
        .map((s) => s?.text || '')
        .join(' ');
    }
    if (kind === 'lever')
      description = [
        data.descriptionPlain,
        ...(Array.isArray(data.lists) ? data.lists.map((s) => s?.content || '') : []),
        data.additionalPlain,
      ]
        .filter(Boolean)
        .join(' ');
    if (kind === 'ashby') {
      const entry = data.jobs?.find((j) => j.id === id && j.isListed !== false);
      description = entry?.descriptionPlain || entry?.descriptionHtml;
    }
  } else {
    // Public HTML fallback only for the allowlisted ATS domains. Parse JSON data,
    // never run scripts, submit forms, send auth cookies or follow arbitrary URLs.
    for (let hop = 0; hop < 3; hop++) {
      const response = await fetchImpl(url.href, options);
      if (response.status >= 300 && response.status < 400) {
        const next = response.headers.get('location');
        await response.body?.cancel();
        if (!next) return null;
        url = allowedUrl(new URL(next, url).href);
        continue;
      }
      const html = await bodyText(response, 2 * 1024 * 1024);
      for (const match of html.matchAll(
        /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi,
      )) {
        try {
          const data = JSON.parse(match[1]);
          const entries = Array.isArray(data)
            ? data
            : [...(Array.isArray(data['@graph']) ? data['@graph'] : []), data];
          const posting = entries.find(
            (e) =>
              e &&
              (Array.isArray(e['@type'])
                ? e['@type'].includes('JobPosting')
                : e['@type'] === 'JobPosting'),
          );
          if (posting?.description) {
            description = posting.description;
            break;
          }
        } catch {
          /* Invalid JSON-LD is not a posting description. */
        }
      }
      break;
    }
  }
  const text = plainText(description);
  return { description: text, resolvedPostingUrl: url.href };
}

// Public requirements only. Bounded queue/cache, two workers, no per-user data.
export function createPostingEnricher({ fetchImpl = fetch, now = Date.now } = {}) {
  const cache = new Map();
  const queue = [];
  let active = 0;
  function pump() {
    while (active < 2 && queue.length) {
      const { job, entry } = queue.shift();
      active++;
      void fetchPostingDetails(job, fetchImpl)
        .then((result) => {
          entry.status = result?.description ? 'ready' : 'unsupported';
          if (result)
            entry.job = {
              ...job,
              ...result,
              detailsLimited: !result.description,
              detailsState: entry.status,
            };
        })
        .catch(() => {
          entry.status = 'unavailable';
        })
        .finally(() => {
          entry.expires = now() + (entry.status === 'ready' ? 3600000 : 1800000);
          active--;
          entry.resolve();
          pump();
        });
    }
  }
  function current(job) {
    const entry = cache.get(job.id);
    return entry && (entry.status === 'pending' || entry.expires > now()) ? entry : null;
  }
  return {
    apply(job) {
      if (!job.detailsLimited) return job;
      const entry = current(job);
      return entry?.job || { ...job, detailsState: entry?.status || 'idle' };
    },
    // The stored posting, or its fetched full version; stable objects for ranking.
    resolve(job) {
      return (job.detailsLimited && current(job)?.job) || job;
    },
    warm(jobs) {
      let added = 0;
      const pending = [];
      for (const job of jobs) {
        if (!job.detailsLimited) continue;
        let entry = current(job);
        if (!entry && added < 8 && queue.length + active < 24) {
          if (cache.size >= 500) {
            const oldest = [...cache].find(([, value]) => value.status !== 'pending');
            if (oldest) cache.delete(oldest[0]);
          }
          entry = { status: 'pending' };
          entry.promise = new Promise((resolve) => {
            entry.resolve = resolve;
          });
          cache.set(job.id, entry);
          queue.push({ job, entry });
          added++;
        }
        if (entry?.status === 'pending') pending.push(entry.promise);
      }
      pump();
      return Promise.all(pending);
    },
  };
}
