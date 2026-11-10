import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchSource, DEFAULT_SOURCES } from '../server/jobs/sources.js';
import { isUSLocation } from '../server/jobs/location.js';

const base = 'https://example.wd1.myworkdayjobs.com/wday/cxs/example/Careers';
const source = (country) => ({
  id: 'workday:example',
  type: 'workday',
  company: 'Example Health',
  label: 'Example Health (Workday)',
  url: `${base}/jobs`,
  ...(country ? { country } : {}),
});
const row = (title, locationsText, id = title.replace(/\W+/g, '-')) => ({
  title,
  locationsText,
  externalPath: `/job/Example/${id}_R1`,
  postedOn: 'Posted 3 Days Ago',
  bulletFields: [`R-${id}`],
});
const json = (value) => new Response(JSON.stringify(value));

test('Workday search posts a fixed internship query and keeps only internships', async () => {
  const bodies = [];
  const result = await fetchSource(source('us'), async (url, options) => {
    assert.equal(url, `${base}/jobs`);
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    bodies.push(JSON.parse(options.body));
    return json({
      total: 2,
      jobPostings: [
        row('Patient Access Intern', 'Boston, MA'),
        row('Registered Nurse', 'Boston, MA'),
        {
          title: 'Bad Path Intern',
          locationsText: 'Boston, MA',
          externalPath: 'https://evil.test/x',
        },
      ],
    });
  });
  assert.deepEqual(bodies, [{ limit: 20, offset: 0, searchText: 'intern', appliedFacets: {} }]);
  assert.deepEqual(
    result.jobs.map((job) => job.title),
    ['Patient Access Intern'],
  );
  const [job] = result.jobs;
  assert.equal(
    job.url,
    'https://example.wd1.myworkdayjobs.com/Careers/job/Example/Patient-Access-Intern_R1',
  );
  assert.equal(job.company, 'Example Health');
  assert.equal(job.detailsLimited, true);
  assert.ok(isUSLocation(job));
  assert.ok(Date.parse(job.publishedAt) < Date.now());
});

test('Workday sites with a country filter ask Workday for US postings only', async () => {
  let body;
  const result = await fetchSource(source('locationCountry'), async (url, options) => {
    body = JSON.parse(options.body);
    return json({ total: 1, jobPostings: [row('Marketing Intern', '3 Locations')] });
  });
  assert.deepEqual(body.appliedFacets, { locationCountry: ['bc33aa3152ec42d4995f4791a106ed09'] });
  assert.ok(isUSLocation(result.jobs[0]));
});

test('mixed Workday sites read details for unclear places and never assume the US', async () => {
  const details = [];
  const result = await fetchSource(source(), async (url) => {
    if (url.endsWith('/jobs'))
      return json({
        total: 4,
        jobPostings: [
          row('Finance Intern', 'Austin, TX'),
          row('Sales Intern', 'DE - Monheim'),
          row('HR Intern', '2 Locations'),
          row('Design Intern', 'London, United Kingdom'),
        ],
      });
    details.push(url);
    return json({
      jobPostingInfo: url.includes('Sales')
        ? { country: { descriptor: 'Germany' }, location: 'Monheim' }
        : {
            country: { descriptor: 'United States of America' },
            location: 'Chicago, IL',
            jobDescription: '<p>Support recruiting.</p>',
          },
    });
  });
  // Clear US and clearly foreign rows need no detail request.
  assert.equal(details.length, 2);
  const byTitle = Object.fromEntries(result.jobs.map((job) => [job.title, job]));
  assert.ok(isUSLocation(byTitle['Finance Intern']));
  assert.equal(isUSLocation(byTitle['Sales Intern']), false);
  assert.equal(isUSLocation(byTitle['Design Intern']), false);
  assert.ok(isUSLocation(byTitle['HR Intern']));
  assert.equal(byTitle['HR Intern'].description, 'Support recruiting.');
  assert.equal(byTitle['HR Intern'].detailsLimited, false);
});

test('Workday pagination stops at the reported total and the three-page cap', async () => {
  const offsets = [];
  const result = await fetchSource(source('us'), async (url, options) => {
    const { offset } = JSON.parse(options.body);
    offsets.push(offset);
    return json({
      // Workday reports the total on the first page only.
      total: offset ? 0 : 100,
      jobPostings: Array.from({ length: 20 }, (_, i) => row(`Intern ${offset + i}`, 'Austin, TX')),
    });
  });
  assert.deepEqual(offsets, [0, 20, 40]);
  assert.equal(result.jobs.length, 60);
  assert.equal(result.truncated, true);
});

test('registered Workday sites use fixed Workday hosts and unique tenants', () => {
  const sites = DEFAULT_SOURCES.filter((s) => s.type === 'workday');
  assert.ok(sites.length > 100);
  for (const site of sites) {
    const url = new URL(site.url);
    assert.match(url.hostname, /^[a-z0-9-]+\.wd\d+\.myworkdayjobs\.com$/);
    assert.match(url.pathname, /^\/wday\/cxs\/[a-z0-9-]+\/[\w-]+\/jobs$/i);
    assert.ok(site.company);
  }
});
