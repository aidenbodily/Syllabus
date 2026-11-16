import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeJobs, fetchSource, DEFAULT_SOURCES } from '../server/jobs/sources.js';
import { rankJobs } from '../server/jobs/search.js';

const now = Date.UTC(2026, 10, 5);
const community = {
  id: 'community:vansh-2027',
  type: 'community',
  label: 'Vansh / CSCareers 2027',
  url: 'https://raw.githubusercontent.com/vanshb03/Summer2027-Internships/dev/.github/scripts/listings.json',
};
const row = (extra = {}) => ({
  id: 'synthetic-1',
  title: 'Cybersecurity Analyst Intern',
  company_name: 'Example Company',
  locations: ['Austin, TX'],
  active: true,
  is_visible: true,
  url: 'https://example.com/intern',
  date_posted: now / 1000 - 86400,
  ...extra,
});
const nyc = {
  id: 'nyc:students',
  type: 'nyc',
  label: 'NYC Open Data student jobs',
  url: 'https://data.cityofnewyork.us/resource/kpav-sd4t.json?$select=job_id,agency,business_title,posting_type&$where=posting_type%3D%27External%27&$limit=100&$offset=0',
};

test('community feed imports active visible recent listings without inventing descriptions or eligibility', () => {
  const jobs = normalizeJobs(
    community,
    [
      row(),
      row({ id: 'closed', active: false }),
      row({ id: 'hidden', is_visible: false }),
      row({ id: 'unspecified', active: undefined }),
      row({ id: 'old', date_posted: now / 1000 - 366 * 86400 }),
      row({ id: 'future', date_posted: now / 1000 + 2 * 86400 }),
      row({ id: 'bad-date', date_posted: 'invalid' }),
      row({ id: 'unsafe', url: 'javascript:alert(1)' }),
    ],
    now,
  );
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].sourceUrl, 'https://github.com/vanshb03/Summer2027-Internships');
  assert.equal(jobs[0].description, '');
  assert.equal(jobs[0].detailsLimited, true);
  assert.equal(jobs[0].deadline, '');
  const ranked = rankJobs(
    jobs,
    { query: 'cybersecurity', region: 'us', level: 'internship', skills: ['python'] },
    now,
  );
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].educationLevel, 'unspecified');
  assert.equal(ranked[0].resumeMatch.score, null);
  const canada = normalizeJobs(community, [row({ locations: ['Toronto, ON'] })], now);
  assert.equal(
    rankJobs(canada, { query: 'cybersecurity', region: 'us', level: 'internship' }, now).length,
    0,
  );
});

test('NYC records exclude internal postings and contacts, preserve requirements and construct official Job ID links', () => {
  const entry = {
    job_id: '123456',
    posting_type: 'External',
    agency: 'EXAMPLE CITY AGENCY',
    business_title: 'Digital Forensics Aide',
    career_level: 'Student',
    civil_service_title: 'COLLEGE AIDE',
    work_location: '123 Example Plaza',
    job_description: 'Assist digital forensics investigations.',
    minimum_qual_requirements: 'Matriculated at a college.',
    preferred_skills: 'Python Linux.',
    post_until: '25-DEC-2026',
    posting_date: '2026-11-01T00:00:00.000',
    recruitment_contact: 'private-contact@example.test',
    to_apply: 'Do not import this contact field.',
  };
  const jobs = normalizeJobs(
    nyc,
    [
      entry,
      { ...entry, job_id: '234567', posting_type: 'Internal' },
      { ...entry, job_id: 'bad/../id' },
    ],
    now,
  );
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].url, 'https://cityjobs.nyc.gov/jobs?q=123456');
  assert.equal(jobs[0].deadline, '2026-12-25');
  assert.match(jobs[0].description, /Matriculated/);
  assert.ok(!JSON.stringify(jobs).includes('private-contact'));
  assert.ok(!JSON.stringify(jobs).includes('Do not import'));
  assert.equal(
    rankJobs(jobs, { query: 'digital forensics', region: 'us', level: 'student' }, now).length,
    1,
  );
  assert.equal(normalizeJobs(nyc, [{ ...entry, post_until: '31-FEB-2027' }], now)[0].deadline, '');
  assert.equal(
    rankJobs(
      jobs,
      { query: 'digital forensics', region: 'us', level: 'student' },
      Date.UTC(2026, 11, 26),
    ).length,
    0,
  );
});

test('NYC pagination remains fixed, ordered and bounded, ignoring payload URLs', async () => {
  const urls = [];
  const result = await fetchSource(nyc, async (url) => {
    urls.push(new URL(url));
    return Response.json(
      Array.from({ length: 100 }, (_, i) => ({
        job_id: String(100000 + urls.length * 100 + i),
        posting_type: 'External',
        agency: 'Example Agency',
        business_title: 'Engineering Intern',
        job_description: 'Engineering internship.',
      })),
    );
  });
  assert.equal(result.jobs.length, 300);
  assert.equal(result.truncated, true);
  assert.deepEqual(
    urls.map((u) => u.searchParams.get('$offset')),
    ['0', '100', '200'],
  );
  assert.ok(
    urls.every(
      (u) =>
        u.hostname === 'data.cityofnewyork.us' && u.searchParams.get('$where').includes('External'),
    ),
  );
});

test('new public feeds preserve fixed field projection and required active/visibility checks', () => {
  const municipal = DEFAULT_SOURCES.find((s) => s.type === 'nyc');
  const student = DEFAULT_SOURCES.find((s) => s.type === 'community');
  assert.ok(municipal && student);
  const url = new URL(municipal.url);
  assert.ok(url.searchParams.get('$select').includes('minimum_qual_requirements'));
  assert.ok(!url.searchParams.get('$select').includes('recruitment_contact'));
  assert.match(url.searchParams.get('$where'), /posting_type = 'External'/);
  assert.equal(new URL(student.url).hostname, 'raw.githubusercontent.com');
});

test('field Himalayas feeds stay on the registered US endpoint with unique ids', () => {
  const feeds = DEFAULT_SOURCES.filter((s) => s.type === 'himalayas');
  assert.ok(feeds.length > 2);
  assert.equal(new Set(DEFAULT_SOURCES.map((s) => s.id)).size, DEFAULT_SOURCES.length);
  for (const field of ['marketing', 'education', 'social work', 'sports'])
    for (const [param, value] of [
      ['employment_type', 'Intern'],
      ['seniority', 'Entry-level'],
    ])
      assert.ok(
        feeds.some((s) => {
          const url = new URL(s.url);
          return (
            url.origin === 'https://himalayas.app' &&
            url.searchParams.get('country') === 'US' &&
            url.searchParams.get('q') === field &&
            url.searchParams.get(param) === value
          );
        }),
        `${field} ${value}`,
      );
});
