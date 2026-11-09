import assert from 'node:assert/strict';
import test from 'node:test';
import { jobPostingKey } from '../shared/jobIdentity.js';
import { rankJobs } from '../server/jobs/search.js';

test('ATS aliases and tracking links identify the same posting', () => {
  for (const [a, b] of [
    [
      'https://job-boards.greenhouse.io/Example/jobs/1234?gh_src=x',
      'https://boards.greenhouse.io/example/jobs/1234',
    ],
    [
      'https://boards.greenhouse.io/embed/job_app?for=example&token=1234',
      'https://boards.greenhouse.io/example/jobs/1234',
    ],
    [
      'https://jobs.smartrecruiters.com/Example/12345-role-slug',
      'https://jobs.smartrecruiters.com/example/12345',
    ],
    [
      'https://jobs.lever.co/Example/12345678-1234-1234-1234-123456789abc?lever-source=x',
      'https://jobs.lever.co/example/12345678-1234-1234-1234-123456789abc',
    ],
    [
      'https://example.wd5.myworkdayjobs.com/en-US/External/job/Austin/Intern_R123',
      'https://example.wd5.myworkdayjobs.com/External/job/Intern_R123?source=x',
    ],
    [
      'https://example.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/123',
      'https://example.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/123',
    ],
  ])
    assert.equal(jobPostingKey(a), jobPostingKey(b));
  assert.equal(jobPostingKey('javascript:alert(1)'), '');
});

test('same-titled roles with distinct requisitions or employers are preserved', () => {
  assert.notEqual(
    jobPostingKey('https://jobs.smartrecruiters.com/Example/111-intern'),
    jobPostingKey('https://jobs.smartrecruiters.com/Example/222-intern'),
  );
  assert.notEqual(
    jobPostingKey('https://boards.greenhouse.io/example/jobs/123'),
    jobPostingKey('https://boards.greenhouse.io/other/jobs/123'),
  );
});

test('deduplication retains all source aliases so previously saved roles remain recognized', () => {
  const base = {
    title: 'Software Intern',
    company: 'Example',
    location: 'Austin, TX',
    employmentType: 'Internship',
    description: 'Python software development.',
    tags: [],
  };
  const results = rankJobs(
    [
      {
        ...base,
        id: 'short',
        url: 'https://go.vansh.nyc/A1',
        resolvedPostingUrl: 'https://jobs.smartrecruiters.com/Example/111-intern',
      },
      { ...base, id: 'direct', url: 'https://jobs.smartrecruiters.com/example/111' },
    ],
    { query: 'software', region: 'us', level: 'internship' },
  );
  assert.equal(results.length, 1);
  assert.deepEqual(new Set(results[0].duplicateIds), new Set(['short', 'direct']));
  assert.ok(results[0].duplicateUrls.includes('https://go.vansh.nyc/A1'));
});
