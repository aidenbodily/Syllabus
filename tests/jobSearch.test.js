import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeJobs, fetchSource } from '../server/jobs/sources.js';
import {
  classifyLevel,
  rankJobs,
  parseSearchParams,
  createSearchService,
} from '../server/jobs/search.js';

const source = {
  id: 'greenhouse:demo',
  type: 'greenhouse',
  company: 'Demo Employer',
  label: 'Demo Employer (Greenhouse)',
};
const job = (id, title, extra = {}) => ({
  id,
  title,
  company: 'Demo Employer',
  location: 'New York, USA',
  description: 'JavaScript software development',
  url: `https://example.com/jobs/${id}`,
  source: source.label,
  ...extra,
});

test('normalizes public ATS shapes, safe URLs, plain text and unlisted jobs', () => {
  const jobs = normalizeJobs(source, {
    jobs: [
      {
        id: 1,
        title: 'Software Intern',
        absolute_url: 'https://example.com/job/1',
        location: { name: 'NYC' },
        content: '&lt;p&gt;JavaScript &amp; testing&lt;/p&gt;',
      },
      { id: 2, title: 'Bad URL', absolute_url: 'javascript:alert(1)' },
    ],
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].description, 'JavaScript & testing');
  assert.equal(jobs[0].location, 'NYC');
  assert.equal(
    normalizeJobs(
      { ...source, type: 'ashby' },
      { jobs: [{ title: 'Hidden Intern', isListed: false, jobUrl: 'https://example.com/1' }] },
    ).length,
    0,
  );
  assert.throws(() => normalizeJobs(source, { error: 'bad shape' }), /format/);
});

test('levels reward internships, keep unspecified neutral and avoid internal/senior-student false positives', () => {
  assert.equal(classifyLevel('Software engineering internship'), 'internship');
  assert.equal(classifyLevel('Internal auditor'), 'unspecified');
  assert.equal(classifyLevel('Software intern for rising seniors'), 'internship');
  assert.equal(classifyLevel('Junior accountant'), 'entry');
  assert.equal(classifyLevel('Operations Analyst', '', 'Entry-level'), 'entry');
  assert.equal(classifyLevel('Senior designer'), 'experienced');
  const results = rankJobs(
    [
      job('s', 'Senior Software Engineer'),
      job('u', 'Software Engineer'),
      job('e', 'Junior Software Engineer'),
      job('i', 'Software Intern'),
    ],
    { query: 'software', location: '', remote: false, level: 'student' },
  );
  assert.deepEqual(
    results.map((item) => item.id),
    ['i', 'e', 'u'],
  );
  assert.deepEqual(
    results.map((item) => item.levelAdjustment),
    [35, 10, 0],
  );
});

test('filters location/remote/intern-only and deduplicates without losing separate locations', () => {
  const records = [
    job('1', 'Software Intern', { remote: true }),
    job('2', 'Software Intern', {
      remote: true,
      url: 'https://example.com/jobs/1?utm_source=feed',
    }),
    job('3', 'Software Intern', { location: 'London', remote: true }),
    job('4', 'Junior Software Engineer', { remote: false }),
  ];
  const results = rankJobs(records, {
    query: 'software',
    location: 'New York',
    remote: true,
    level: 'internship',
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].title, 'Software Intern');
  assert.equal(
    rankJobs(records, { query: 'marketing', location: '', remote: false, level: 'student' }).length,
    0,
  );
});

test('validates query boundaries and rejects arbitrary upstream URL parameters', () => {
  assert.throws(() => parseSearchParams(new URLSearchParams('query=x')), /2/);
  assert.throws(
    () => parseSearchParams(new URLSearchParams('query=intern&url=http://localhost')),
    /parameter/,
  );
  assert.throws(
    () => parseSearchParams(new URLSearchParams('query=intern&remote=maybe')),
    /remote/,
  );
  assert.equal(
    parseSearchParams(new URLSearchParams('query=  design  &remote=true')).query,
    'design',
  );
});

test('search coalesces concurrent source loads, caches them and reports partial failures honestly', async () => {
  let requests = 0;
  const sources = [
    { ...source, url: 'https://example.com/good' },
    { ...source, id: 'bad', url: 'https://example.com/bad' },
  ];
  const search = createSearchService({
    sources,
    fetchImpl: async (url) => {
      requests += 1;
      if (url.endsWith('bad')) return new Response('', { status: 503 });
      return Response.json({
        jobs: [
          {
            id: 1,
            title: 'Design Intern',
            absolute_url: 'https://example.com/job/1',
            location: { name: 'Remote - US' },
          },
        ],
      });
    },
  });
  const criteria = parseSearchParams(new URLSearchParams('query=design'));
  const [a, b] = await Promise.all([search(criteria), search(criteria)]);
  assert.equal(a.jobs.length, 1);
  assert.equal(b.sources.filter((item) => item.status === 'unavailable').length, 1);
  await search(criteria);
  assert.equal(requests, 3); // the failing source is retried once
});

test('keyword matching uses word boundaries and expired deadlines are not served', () => {
  const records = [
    job('1', 'Internal auditor'),
    job('2', 'Design Intern', { deadline: '2020-01-01' }),
    job('3', 'Design Internship'),
  ];
  const results = rankJobs(records, {
    query: 'intern',
    location: '',
    remote: false,
    level: 'student',
  });
  assert.deepEqual(
    results.map((item) => item.id),
    ['3'],
  );
});

test('remaining provider shapes preserve location, source and safe application links', () => {
  const lever = normalizeJobs({ ...source, type: 'lever' }, [
    {
      id: 'l',
      text: 'Marketing Intern',
      categories: { location: 'London', commitment: 'Intern' },
      hostedUrl: 'https://example.com/l',
      workplaceType: 'remote',
    },
  ]);
  assert.equal(lever[0].remote, true);
  assert.equal(lever[0].employmentType, 'Intern');
  const ashby = normalizeJobs(
    { ...source, type: 'ashby' },
    {
      jobs: [
        {
          id: 'a',
          title: 'Research Intern',
          location: 'Boston',
          secondaryLocations: [{ location: 'New York' }],
          isListed: true,
          jobUrl: 'https://example.com/a',
          descriptionPlain: 'Biology lab',
        },
      ],
    },
  );
  assert.match(ashby[0].location, /Boston; New York/);
  const arbeitnow = normalizeJobs(
    { ...source, type: 'arbeitnow' },
    {
      data: [
        {
          slug: 'eu',
          title: 'Design Intern',
          company_name: 'Demo Studio',
          location: 'Berlin',
          url: 'https://example.com/eu',
        },
      ],
    },
  );
  assert.equal(arbeitnow[0].company, 'Demo Studio');
  const jobicy = normalizeJobs(
    { ...source, type: 'jobicy' },
    {
      jobs: [
        {
          id: 1,
          jobTitle: 'Finance Intern',
          companyName: 'Demo Finance',
          jobGeo: 'USA',
          url: 'https://example.com/finance',
          jobType: ['Internship'],
        },
      ],
    },
  );
  assert.equal(classifyLevel(jobicy[0].title, jobicy[0].employmentType), 'internship');
});

test('punctuation-heavy skills are literal and word boundaries work around all letters', () => {
  const criteria = { query: 'c++', location: '', remote: false, level: 'student' };
  assert.equal(rankJobs([job('1', 'C++ Intern')], criteria).length, 1);
  assert.equal(rankJobs([job('2', 'Marketing Intern')], { ...criteria, query: 'mark' }).length, 0);
});

test('explicit provider seniority is honored even if the title omits it', () => {
  const results = rankJobs([job('1', 'Product Analyst', { experienceLevel: 'Senior' })], {
    query: 'product',
    location: '',
    remote: false,
    level: 'student',
  });
  assert.equal(results.length, 0);
});

test('HTTP boundary rejects methods/unknown parameters before querying upstream and returns partial results', async () => {
  const { createJobsHandler } = await import('../server/jobs/http.js');
  let queries = 0;
  const handler = createJobsHandler(async () => {
    queries++;
    return { jobs: [], total: 0, sources: [{ status: 'ok' }] };
  });
  const invoke = async (url, method = 'GET') => {
    const output = {};
    const response = {
      setHeader() {},
      writeHead(status, headers) {
        output.status = status;
        output.headers = headers;
      },
      end(body) {
        output.body = JSON.parse(body);
      },
    };
    await handler({ url, method, socket: { remoteAddress: '127.0.0.1' } }, response);
    return output;
  };
  assert.equal((await invoke('/api/jobs?query=design', 'POST')).status, 405);
  assert.equal((await invoke('/api/jobs?query=design&url=http://localhost')).status, 400);
  assert.equal(queries, 0);
  assert.equal((await invoke('/api/jobs?query=design')).status, 200);
  assert.equal(queries, 1);
});

test('pagination is bounded and never follows a response-provided URL', async () => {
  const urls = [];
  const source = {
    id: 'arbeitnow:test',
    type: 'arbeitnow',
    label: 'Demo feed',
    url: 'https://example.com/feed?page=1',
  };
  const result = await fetchSource(source, async (url) => {
    urls.push(url);
    return Response.json({
      data: [
        {
          slug: String(urls.length),
          title: 'Research Intern',
          company_name: 'Demo Labs',
          url: `https://example.com/jobs/${urls.length}`,
          location: 'Remote',
        },
      ],
      links: { next: 'http://127.0.0.1/private' },
    });
  });
  assert.equal(result.truncated, true);
  assert.equal(urls.length, 3);
  assert.ok(urls.every((url) => new URL(url).hostname === 'example.com'));
});

test('workplace-only locations use the geographic title suffix without changing the title', () => {
  const jobs = normalizeJobs(source, {
    jobs: [
      {
        id: 'a',
        title: 'Product Manager Intern (2027) - Austin, TX',
        location: { name: 'In-Office' },
        absolute_url: 'https://example.com/a',
      },
      {
        id: 'b',
        title: 'Design Intern — London, UK',
        location: { name: 'Hybrid' },
        absolute_url: 'https://example.com/b',
      },
      {
        id: 'c',
        title: 'Finance Intern (Boston, MA)',
        location: { name: 'Remote' },
        absolute_url: 'https://example.com/c',
      },
      {
        id: 'd',
        title: 'Design Intern - Growth',
        location: { name: 'In-Office' },
        absolute_url: 'https://example.com/d',
      },
      {
        id: 'e',
        title: 'Design Intern - Austin, TX',
        location: { name: 'New York, NY' },
        absolute_url: 'https://example.com/e',
      },
    ],
  });
  assert.equal(jobs[0].location, 'Austin, TX');
  assert.equal(jobs[0].workplace, 'In-office');
  assert.equal(jobs[0].title, 'Product Manager Intern (2027) - Austin, TX');
  assert.equal(jobs[1].location, 'London, UK');
  assert.equal(jobs[1].workplace, 'Hybrid');
  assert.equal(jobs[2].location, 'Boston, MA');
  assert.equal(jobs[2].remote, true);
  assert.equal(jobs[3].location, 'Location not specified');
  assert.equal(jobs[4].location, 'New York, NY');
});

test('US locations are the default; international and ambiguous remote jobs require opting out', () => {
  const records = [
    job('us', 'Design Intern', { location: 'Austin, TX' }),
    job('remote-us', 'Design Intern', { location: 'Remote - United States', remote: true }),
    job('london', 'Design Intern', { location: 'London, UK' }),
    job('unknown', 'Design Intern', { location: 'Remote', remote: true }),
    job('canada', 'Design Intern', { location: 'Toronto, Canada' }),
    job('wa', 'Design Intern', { location: 'Vancouver, WA' }),
    job('bc', 'Design Intern', { location: 'Vancouver, BC, Canada' }),
    job('world', 'Design Intern', { location: 'Worldwide', remote: true }),
  ];
  const criteria = parseSearchParams(new URLSearchParams('query=design'));
  assert.equal(criteria.region, 'us');
  assert.deepEqual(
    rankJobs(records, criteria).map((j) => j.id),
    ['us', 'remote-us', 'wa'],
  );
  assert.equal(rankJobs(records, { ...criteria, region: 'all' }).length, records.length);
  assert.throws(
    () => parseSearchParams(new URLSearchParams('query=design&region=maybe')),
    /region/,
  );
});

test('structured country evidence wins over ambiguous location text, including secondary locations', () => {
  const records = normalizeJobs(
    { ...source, type: 'ashby' },
    {
      jobs: [
        {
          id: 'ca',
          title: 'Design Intern',
          location: 'Remote',
          address: { postalAddress: { addressCountry: 'CA' } },
          jobUrl: 'https://example.com/ca',
        },
        {
          id: 'us',
          title: 'Design Intern',
          location: 'Remote',
          address: { postalAddress: { addressCountry: 'US' } },
          jobUrl: 'https://example.com/us',
        },
        {
          id: 'both',
          title: 'Design Intern',
          location: 'London',
          address: { postalAddress: { addressCountry: 'GB' } },
          secondaryLocations: [
            { location: 'Remote', address: { postalAddress: { addressCountry: 'US' } } },
          ],
          jobUrl: 'https://example.com/both',
        },
      ],
    },
  );
  const results = rankJobs(records, { query: 'design', region: 'us' });
  assert.deepEqual(
    results.map((j) => j.id),
    [`${source.id}:us`, `${source.id}:both`],
  );
});
