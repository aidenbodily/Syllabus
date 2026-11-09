import assert from 'node:assert/strict';
import test from 'node:test';
import { rankJobs } from '../server/jobs/search.js';
import { scoreSkills } from '../shared/jobMatch.js';

const job = (id, title, text) => ({
  id,
  title,
  company: 'Example Employer',
  location: 'Austin, TX',
  employmentType: 'Intern',
  description: `Currently pursuing a bachelor’s degree. ${text}`,
  url: `https://example.com/jobs/${id}`,
  tags: [],
});
const criteria = { query: 'cybersecurity', region: 'us', level: 'internship' };
const skills = ['cybersecurity', 'python', 'linux', 'siem', 'splunk', 'nist', 'excel', 'sql'];

test('resume matching never promotes irrelevant finance/security boilerplate above cyber roles', () => {
  const jobs = [
    job(
      'finance',
      'Finance Intern',
      'Excel SQL. All interns complete cybersecurity awareness training.',
    ),
    job(
      'cyber',
      'Cybersecurity Intern',
      'Monitor SIEM alerts and perform incident response using Python, Linux, Splunk and NIST.',
    ),
    job(
      'physical',
      'Physical Security Intern',
      'Guard building entrances and manage badges. Our company values security.',
    ),
    job(
      'eng',
      'Security Engineering Intern',
      'Develop cloud security controls and investigate threats with Linux and Python.',
    ),
    job(
      'controls',
      'Automation & Controls Engineering Intern (Summer 2027)',
      'Python. All staff complete cybersecurity awareness training.',
    ),
    job(
      'rf',
      'RF Hardware Intern (Winter 2027)',
      'Python. Help build satellite payloads. Our company invests in cybersecurity.',
    ),
  ];
  const plain = rankJobs(jobs, criteria);
  const ranked = rankJobs(jobs, { ...criteria, skills });
  assert.ok(ranked.length >= 2);
  assert.ok(['cyber', 'eng'].includes(ranked[0].id));
  assert.ok(!ranked.some((j) => ['finance', 'physical', 'controls', 'rf'].includes(j.id)));
  assert.deepEqual(new Set(ranked.map((j) => j.id)), new Set(plain.map((j) => j.id)));
});

test('security internships with actual cyber duties remain eligible even without cyber in the title', () => {
  const jobs = [
    job('generic', 'Security Intern', 'Monitor SIEM alerts and perform incident response.'),
    job(
      'grc',
      'IT Audit Intern',
      'Conduct information security assessments against NIST controls.',
    ),
  ];
  assert.equal(rankJobs(jobs, criteria).length, 2);
  assert.equal(rankJobs(jobs, { ...criteria, query: 'cyber security' }).length, 2);
});

test('role/query relevance stays ahead of resume overlap within the same eligibility tier', () => {
  const jobs = [
    job(
      'body',
      'Technology Intern',
      'Support incident response and vulnerability management. Excel.',
    ),
    job('title', 'Cybersecurity Intern', 'Python Linux SIEM Splunk NIST.'),
  ];
  const results = rankJobs(jobs, { ...criteria, skills: ['excel'] });
  assert.equal(results[0].id, 'title');
  const software = rankJobs(
    [
      job('body', 'Technology Intern', 'Develop software applications. Excel.'),
      job('title', 'Software Intern', 'Python Linux.'),
    ],
    { ...criteria, query: 'software', skills: ['excel'] },
  );
  assert.equal(software[0].id, 'title');
});

test('a generic one-skill posting does not get a perfect ranking score against a technical resume', () => {
  const broad = scoreSkills('Excel.', skills);
  const specific = scoreSkills('Cybersecurity Python Linux SIEM Splunk NIST Docker.', skills);
  assert.ok(specific.score > broad.score);
});

test('cyber searches reject physical security, degree-only mentions and incidental incident response', () => {
  const jobs = [
    job(
      'physical-analyst',
      'Security Analyst Intern',
      'Support physical security and program security. Study criminal justice or emergency management.',
    ),
    job(
      'export',
      'Export Compliance Intern',
      'Help manage export records. Enrolled in business or information security.',
    ),
    job(
      'ai',
      'AI Software Engineering Intern',
      'Build software features, maintain pipelines and participate in incident response.',
    ),
    job(
      'analytics',
      'Data Analytics Intern',
      'The Cybersecurity Intern will support information security. Support incident response and vulnerability management.',
    ),
    job(
      'soc',
      'Security Analyst Intern',
      'Monitor SIEM alerts and investigate malicious network traffic.',
    ),
  ];
  assert.deepEqual(
    rankJobs(jobs, { ...criteria, skills }).map((j) => j.id),
    ['soc'],
  );
});

test('terms match whole words only, including symbols and accented letters', () => {
  const posting = (title) => ({ ...job(title, title, ''), title });
  for (const [query, title, expected] of [
    ['java', 'Java Intern', 1],
    ['java', 'Javascript Intern', 0],
    ['c++', 'C++ Intern', 1],
    ['art', 'Smart Intern', 0],
    ['art', 'Art Intern', 1],
    ['ux', 'UX/UI Intern', 1],
    ['école', 'École Intern', 1],
  ])
    assert.equal(
      rankJobs([posting(title)], { query, region: 'us', level: 'internship' }).length,
      expected,
      `${query} vs ${title}`,
    );
});

test('postings that name only past terms are hidden', async () => {
  const { pastTerm } = await import('../server/jobs/search.js');
  const nov2026 = Date.UTC(2026, 10, 9);
  for (const [title, expected] of [
    ['Workforce Intern - Summer 2025 (Unpaid)', true],
    ['Workforce Intern - Spring or Summer 2026', true],
    ['Fall 2026 Student Internship', false],
    ['Winter 2026 Intern', false],
    ['Summer 2027 Intern', false],
    ['2026-2027 Teaching Intern', false],
    ['Marketing Intern', false],
  ])
    assert.equal(pastTerm(title, nov2026), expected, title);
});
