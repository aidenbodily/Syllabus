import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeJobs, fetchSource } from '../server/jobs/sources.js';
import { rankJobs, createSearchService } from '../server/jobs/search.js';

const himalayas = {
  id: 'himalayas:us',
  type: 'himalayas',
  label: 'Himalayas US internships',
  refreshMs: 86400000,
  url: 'https://himalayas.app/jobs/api/search?country=US&employment_type=Intern&page=1',
};
const remoteJob = (extra = {}) => ({
  title: 'Design Intern',
  companyName: 'Example Studio',
  employmentType: 'Intern',
  seniority: ['Entry-level'],
  locationRestrictions: ['United States'],
  description: '<p>Currently pursuing a bachelor’s degree in design.</p>',
  expiryDate: 4070908800,
  pubDate: 1793836800,
  guid: 'https://himalayas.app/companies/example/jobs/design-intern',
  applicationLink: 'https://himalayas.app/companies/example/jobs/design-intern?utm_source=api',
  ...extra,
});
const smart = {
  id: 'smartrecruiters:Example',
  type: 'smartrecruiters',
  company: 'Example Employer',
  label: 'Example Employer (SmartRecruiters)',
  url: 'https://api.smartrecruiters.com/v1/companies/Example/postings?country=us&q=intern&destination=PUBLIC&limit=100&offset=0',
};

test('Himalayas preserves required apply/source links, US eligibility, degree text and exact posting expiry', () => {
  const [job] = normalizeJobs(himalayas, { jobs: [remoteJob()] });
  assert.ok(job);
  assert.equal(job.url, remoteJob().applicationLink);
  assert.equal(
    normalizeJobs(himalayas, { jobs: [remoteJob({ expiryDate: 'invalid' })] }).length,
    0,
  );
  assert.equal(job.sourceUrl, remoteJob().guid);
  assert.equal(job.remote, true);
  assert.equal(job.experienceLevel, 'Entry-level');
  assert.equal(job.deadline, '');
  assert.equal(job.expiresAt, new Date(4070908800000).toISOString());
  const criteria = { query: 'design', region: 'us', level: 'internship' };
  assert.equal(rankJobs([job], criteria, Date.UTC(2026, 10, 5))[0].educationLevel, 'undergraduate');
  assert.equal(rankJobs([job], criteria, 4070908800000).length, 0);
  const worldwide = normalizeJobs(himalayas, { jobs: [remoteJob({ locationRestrictions: [] })] });
  assert.equal(rankJobs(worldwide, criteria).length, 0);
});

test('SmartRecruiters details normalize full qualifications and exclude internal or inactive records', () => {
  const detail = {
    id: '123',
    name: 'Marketing Intern',
    company: { name: 'Example Employer' },
    location: { city: 'Boston', region: 'MA', country: 'us', hybrid: true },
    postingUrl: 'https://jobs.smartrecruiters.com/Example/123-marketing-intern',
    typeOfEmployment: { label: 'Intern' },
    experienceLevel: { label: 'Internship' },
    jobAd: {
      sections: {
        jobDescription: { text: '<p>Marketing work.</p>' },
        qualifications: { text: '<p>Enrolled in a bachelor’s degree.</p>' },
      },
    },
    visibility: 'PUBLIC',
    active: true,
  };
  const jobs = normalizeJobs(smart, {
    content: [
      detail,
      { ...detail, id: 'private', visibility: 'INTERNAL' },
      { ...detail, id: 'closed', active: false },
    ],
  });
  assert.equal(jobs.length, 1);
  assert.match(jobs[0].description, /bachelor/);
  assert.equal(jobs[0].location, 'Boston, MA, us');
  assert.equal(jobs[0].workplace, 'Hybrid');
  assert.equal(jobs[0].experienceLevel, 'Internship');
});

test('Himalayas pagination stays on its registered endpoint and stops at the coverage cap', async () => {
  const urls = [];
  const result = await fetchSource(himalayas, async (url) => {
    urls.push(new URL(url));
    return Response.json({
      jobs: Array.from({ length: 20 }, (_, i) =>
        remoteJob({ guid: `https://himalayas.app/companies/example/jobs/${urls.length}-${i}` }),
      ),
      next: 'http://127.0.0.1/private',
    });
  });
  assert.equal(result.jobs.length, 60);
  assert.equal(result.truncated, true);
  assert.deepEqual(
    urls.map((url) => url.searchParams.get('page')),
    ['1', '2', '3'],
  );
  assert.ok(
    urls.every(
      (url) => url.hostname === 'himalayas.app' && url.searchParams.get('country') === 'US',
    ),
  );
});

test('SmartRecruiters fetches bounded public internship details from constructed URLs, never response refs', async () => {
  const urls = [];
  const result = await fetchSource(smart, async (url) => {
    urls.push(new URL(url));
    if (new URL(url).pathname.endsWith('/postings'))
      return Response.json({
        totalFound: 80,
        content: [
          { id: 'internal-job', name: 'Internal Auditor', ref: 'http://127.0.0.1/private' },
          ...Array.from({ length: 25 }, (_, i) => ({
            id: String(i),
            name: 'Design Intern',
            ref: 'http://127.0.0.1/private',
          })),
        ],
      });
    const id = new URL(url).pathname.split('/').at(-1);
    return Response.json({
      id,
      name: 'Design Intern',
      location: { city: 'Austin', region: 'TX', country: 'us' },
      jobAd: {
        sections: { qualifications: { text: 'Currently enrolled in a bachelor’s degree.' } },
      },
      postingUrl: `https://jobs.smartrecruiters.com/Example/${id}-design-intern`,
      active: true,
      visibility: 'PUBLIC',
    });
  });
  assert.equal(result.jobs.length, 20);
  assert.equal(result.truncated, true);
  assert.equal(urls.length, 21);
  assert.ok(urls.every((url) => url.hostname === 'api.smartrecruiters.com'));
  assert.ok(urls.every((url) => !url.pathname.includes('internal-job')));
});

test('daily feeds do not re-download on the normal hourly refresh check', async () => {
  let time = 1000;
  let calls = 0;
  const search = createSearchService({
    sources: [himalayas],
    now: () => time,
    fetchImpl: async () => {
      calls++;
      return Response.json({ jobs: [remoteJob()] });
    },
  });
  await search.warm();
  time += 3600001;
  await search.warm();
  assert.equal(calls, 1);
  time += 86400000;
  await search.warm();
  assert.equal(calls, 2);
});

test('Himalayas feeds load one at a time so parallel refreshes do not burst the shared allowance', async () => {
  let active = 0;
  let peak = 0;
  const fetchImpl = async () => {
    peak = Math.max(peak, ++active);
    await new Promise((resolve) => setTimeout(resolve, 20));
    active--;
    return new Response(JSON.stringify({ jobs: [remoteJob()] }));
  };
  const feeds = ['a', 'b'].map((id) => ({ ...himalayas, id: `himalayas:${id}` }));
  const results = await Promise.all(feeds.map((source) => fetchSource(source, fetchImpl)));
  assert.equal(peak, 1);
  assert.deepEqual(
    results.map((result) => result.jobs.length),
    [1, 1],
  );
});

test('Himalayas retries a rate-limited page instead of failing the feed', async () => {
  let calls = 0;
  const result = await fetchSource(himalayas, async () =>
    ++calls === 1
      ? new Response('', { status: 429 })
      : new Response(JSON.stringify({ jobs: [remoteJob()] })),
  );
  assert.equal(calls, 2);
  assert.equal(result.jobs.length, 1);
  await assert.rejects(
    fetchSource(himalayas, async () => new Response('', { status: 500 })),
    /HTTP 500/,
  );
});

test('a failed later page keeps earlier pages and marks the feed as partial', async () => {
  let page = 0;
  const result = await fetchSource({ ...himalayas, id: 'himalayas:partial' }, async () =>
    ++page === 1
      ? new Response(
          JSON.stringify({
            jobs: Array.from({ length: 20 }, (_, i) =>
              remoteJob({ guid: `https://himalayas.app/companies/example/jobs/p-${i}` }),
            ),
          }),
        )
      : new Response('', { status: 500 }),
  );
  assert.equal(result.jobs.length, 20);
  assert.equal(result.truncated, true);
});
