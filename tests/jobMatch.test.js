import assert from 'node:assert/strict';
import test from 'node:test';
import { extractSkills, scoreSkills } from '../shared/jobMatch.js';
import { rankJobs, parseSearchParams } from '../server/jobs/search.js';

test('resume skill extraction handles concrete aliases and ignores contact text and substrings', () => {
  const skills = extractSkills(
    'Synthetic resume: JavaScript, React.js, PostgreSQL, C++, AWS, Microsoft Excel. sql@example.com https://example.com/python Marketing internal tools.',
  );
  for (const id of ['javascript', 'react', 'sql', 'cpp', 'aws', 'excel'])
    assert.ok(skills.includes(id));
  assert.ok(!skills.includes('python'));
  assert.equal(
    extractSkills('Internal auditor: reacting to customer requests.').includes('react'),
    false,
  );
});

test('matching reports recognized listed skills with evidence and keeps unknown postings unscored', () => {
  const match = scoreSkills('Build React applications with JavaScript and SQL.', [
    'react',
    'javascript',
  ]);
  assert.equal(match.matched.length, 2);
  assert.equal(match.listed.length, 3);
  assert.deepEqual(match.missing, ['SQL']);
  assert.equal(match.score, 4 / 5);
  assert.equal(scoreSkills('Work with a helpful team.', ['react']).score, null);
});

test('API accepts only canonical skill IDs, never raw resume text or arbitrary profile fields', () => {
  assert.deepEqual(
    parseSearchParams(new URLSearchParams('query=software&skills=react,javascript')).skills,
    ['react', 'javascript'],
  );
  assert.throws(
    () => parseSearchParams(new URLSearchParams('query=software&skills=student@example.com')),
    /skill/i,
  );
  assert.throws(
    () => parseSearchParams(new URLSearchParams('query=software&resume=private%20text')),
    /parameter/,
  );
});

test('resume skills rank all matching jobs before the 100-result cap while US/undergrad eligibility stays first', () => {
  const base = {
    company: 'Example Studio',
    title: 'Software Intern',
    location: 'Austin, TX',
    employmentType: 'Internship',
    description: 'Currently pursuing a bachelor’s degree. Python.',
    tags: [],
  };
  const jobs = Array.from({ length: 105 }, (_, i) => ({
    ...base,
    id: String(i),
    url: `https://example.com/jobs/${i}`,
  }));
  jobs.push({
    ...base,
    id: 'best',
    url: 'https://example.com/jobs/best',
    description: 'Currently pursuing a bachelor’s degree. React JavaScript.',
  });
  jobs.push({
    ...base,
    id: 'phd',
    url: 'https://example.com/jobs/phd',
    title: 'Software PhD Intern',
    description: 'React JavaScript.',
  });
  const result = rankJobs(jobs, {
    query: 'software',
    region: 'us',
    level: 'internship',
    skills: ['react', 'javascript'],
  });
  assert.equal(result[0].id, 'best');
  assert.equal(result[0].resumeMatch.matched.length, 2);
  assert.equal(result.at(-1).id, 'phd');
});
