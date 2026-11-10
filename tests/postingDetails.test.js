import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchPostingDetails, createPostingEnricher } from '../server/jobs/postingDetails.js';

const job = {
  id: 'community:synthetic',
  title: 'Cybersecurity Undergraduate Intern',
  company: 'Example Lab',
  location: 'Austin, TX',
  tags: [],
  description: '',
  detailsLimited: true,
  url: 'https://go.vansh.nyc/Example1',
};

test('community short links resolve to fixed public ATS APIs and supply actual requirements', async () => {
  const urls = [];
  const result = await fetchPostingDetails(job, async (url, options) => {
    urls.push(new URL(url));
    assert.equal(options.redirect, 'manual');
    if (url === 'https://go.vansh.nyc/Example1')
      return new Response(null, {
        status: 302,
        headers: { location: 'https://jobs.smartrecruiters.com/ExampleLab/123456' },
      });
    return Response.json({
      id: '123456',
      name: job.title,
      active: true,
      visibility: 'PUBLIC',
      jobAd: {
        sections: {
          jobDescription: { text: '<p>Investigate incidents and monitor SIEM alerts.</p>' },
          qualifications: { text: 'Bachelor’s degree enrollment. Python Linux Splunk.</p>' },
        },
      },
    });
  });
  assert.match(result.description, /SIEM/);
  assert.match(result.description, /Bachelor/);
  assert.ok(!result.description.includes('<p>'));
  assert.equal(
    urls[1].href,
    'https://api.smartrecruiters.com/v1/companies/ExampleLab/postings/123456',
  );
});

test('posting detail fetch rejects arbitrary/local redirect targets without contacting them', async () => {
  for (const target of [
    'http://127.0.0.1/private',
    'https://evil.example/jobs/1',
    'https://jobs.smartrecruiters.com.evil.example/x',
    'https://user:password@jobs.smartrecruiters.com/Example/1',
  ]) {
    const urls = [];
    await assert.rejects(() =>
      fetchPostingDetails(job, async (url) => {
        urls.push(url);
        return new Response(null, { status: 302, headers: { location: target } });
      }),
    );
    assert.deepEqual(urls, [job.url]);
  }
});

test('public HTML fallback reads only JobPosting JSON-LD and never executes embedded scripts', async () => {
  const result = await fetchPostingDetails(
    { ...job, url: 'https://example.wd5.myworkdayjobs.com/en-US/External/job/Austin/Intern_R1' },
    async () =>
      new Response(
        '<script>throw new Error("never execute")</script><script type="application/ld+json">' +
          JSON.stringify({
            '@type': 'JobPosting',
            description: '<p>Monitor network security. Python and Linux required.</p>',
          }) +
          '</script>',
      ),
  );
  assert.match(result.description, /Python/);
  assert.equal(
    await fetchPostingDetails({ ...job, url: 'https://unknown.example/intern' }, async () => {
      throw new Error('must not fetch');
    }),
    null,
  );
});

test('background enrichment coalesces requests, caches public detail and exposes updated requirements', async () => {
  let release;
  const gate = new Promise((r) => {
    release = r;
  });
  let calls = 0;
  const enrich = createPostingEnricher({
    fetchImpl: async () => {
      calls++;
      await gate;
      return Response.json({
        id: '123',
        name: job.title,
        active: true,
        jobAd: {
          sections: {
            description: {
              text: 'Actual public requirements: monitor SIEM alerts using Python and Splunk. Must be pursuing a bachelor’s degree.',
            },
          },
        },
      });
    },
  });
  const direct = { ...job, url: 'https://jobs.smartrecruiters.com/ExampleLab/123' };
  const a = enrich.warm([direct]);
  const b = enrich.warm([direct]);
  assert.equal(enrich.apply(direct).detailsState, 'pending');
  release();
  await Promise.all([a, b]);
  assert.equal(calls, 1);
  assert.equal(enrich.apply(direct).detailsLimited, false);
  assert.match(enrich.apply(direct).description, /Splunk/);
  await enrich.warm([direct]);
  assert.equal(calls, 1);
});

test('the shared fetch bound includes response bodies, not only response headers', async () => {
  const { limitedFetch } = await import('../server/jobs/postingDetails.js');
  let calls = 0;
  const streams = [];
  const fetcher = limitedFetch(async () => {
    calls++;
    return new Response(
      new ReadableStream({
        start(controller) {
          streams.push(controller);
        },
      }),
    );
  }, 2);
  const requests = Array.from({ length: 4 }, () => fetcher('https://example.com'));
  const first = await Promise.all(requests.slice(0, 2));
  await new Promise((r) => setImmediate(r));
  assert.equal(calls, 2);
  streams[0].close();
  await first[0].text();
  const third = await requests[2];
  assert.equal(calls, 3);
  await first[1].body.cancel();
  await third.body.cancel();
  const fourth = await requests[3];
  await fourth.body.cancel();
});

test('search reranks community listings using original requirements after background enrichment', async () => {
  const { createSearchService } = await import('../server/jobs/search.js');
  const source = {
    id: 'community:example',
    type: 'community',
    label: 'Example community',
    url: 'https://example.com/feed',
  };
  const search = createSearchService({
    sources: [source],
    fetchImpl: async (url) => {
      if (url === source.url)
        return Response.json([
          {
            id: 'original',
            title: job.title,
            company_name: job.company,
            locations: ['Austin, TX'],
            active: true,
            is_visible: true,
            date_posted: Date.now() / 1000,
            url: 'https://jobs.smartrecruiters.com/ExampleLab/123',
          },
        ]);
      return Response.json({
        active: true,
        jobAd: {
          sections: {
            description: {
              text: 'Monitor SIEM alerts with Python and Splunk. Currently pursuing a bachelor’s degree in computer science.',
            },
          },
        },
      });
    },
  });
  const criteria = {
    query: 'cybersecurity',
    region: 'us',
    level: 'internship',
    skills: ['python', 'splunk'],
  };
  let result = await search(criteria);
  assert.equal(result.enriching, true);
  for (let i = 0; i < 10 && result.enriching; i++) {
    await new Promise((r) => setImmediate(r));
    result = await search(criteria);
  }
  assert.equal(result.enriching, false);
  assert.equal(result.jobs[0].detailsLimited, false);
  assert.ok(result.jobs[0].resumeMatch.matched.includes('Splunk'));
  assert.equal(result.jobs[0].educationLevel, 'undergraduate');
});

test('resolved short links and ATS slug variants collapse to one requisition', async () => {
  const { rankJobs } = await import('../server/jobs/search.js');
  const base = {
    title: 'Cybersecurity Intern',
    company: 'Example Company',
    location: 'Austin, TX',
    description: 'Python cybersecurity.',
    employmentType: 'Internship',
    tags: [],
  };
  const jobs = [
    {
      ...base,
      id: 'short',
      url: 'https://go.vansh.nyc/A1',
      resolvedPostingUrl: 'https://jobs.smartrecruiters.com/Example/12345-security-intern',
    },
    { ...base, id: 'direct', url: 'https://jobs.smartrecruiters.com/example/12345' },
    { ...base, id: 'other', url: 'https://jobs.smartrecruiters.com/Example/99999-security-intern' },
  ];
  assert.equal(
    rankJobs(jobs, { query: 'cybersecurity', region: 'us', level: 'internship' }).length,
    2,
  );
});

test('resolved posting identity is retained even when HTML has no readable requirements', async () => {
  const url = 'https://example.wd5.myworkdayjobs.com/External/job/Austin/Intern_R123';
  const result = await fetchPostingDetails(
    { ...job, url },
    async () => new Response('<html>JavaScript application</html>'),
  );
  assert.equal(result.resolvedPostingUrl, url);
  assert.equal(result.description, '');
});

test('a timed-out request fails its stalled body and frees the slot for queued requests', async () => {
  const { limitedFetch } = await import('../server/jobs/postingDetails.js');
  let calls = 0;
  // The first body never sends data or closes, like a stalled upstream connection.
  const fetcher = limitedFetch(async () => {
    calls++;
    return calls === 1
      ? new Response(new ReadableStream({ pull: () => new Promise(() => {}) }))
      : new Response('next');
  }, 1);
  const controller = new AbortController();
  const stalled = await fetcher('https://example.com/stalled', { signal: controller.signal });
  const queued = fetcher('https://example.com/next');
  const reading = stalled.text();
  controller.abort(new Error('timed out'));
  await assert.rejects(reading, /timed out/);
  assert.equal(await (await queued).text(), 'next');
});
