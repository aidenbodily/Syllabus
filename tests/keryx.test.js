import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchSource } from '../server/jobs/sources.js';
const source = {
  id: 'keryx:summer-2027',
  type: 'keryx',
  label: 'Keryx Summer 2027',
  url: 'https://raw.githubusercontent.com/GodlyDonuts/keryx/main/internships/summer-2027.md',
};

test('Keryx term exports import only direct Apply rows, ignoring discovery links and untrusted markup', async () => {
  const posted = new Date().toISOString().slice(0, 10);
  const text = `# Internships\n| Company | Role | Location | Academic eligibility | Posted | Seen in | Apply |\n|---|---|---|---|---|---|---|\n| Example Lab | Cybersecurity Intern | Austin, TX | Current student status | ${posted} | Source | **[Apply →](https://jobs.smartrecruiters.com/ExampleLab/12345)**<br><sub>public posting</sub> |\n| Discovery Co | Software Intern | Boston, MA | unknown | ${posted} | Source | [view job · aggregator](https://example.com/discovery/1) |\n| Bad Company | Test Intern | Boston, MA | unknown | ${posted} | Source | [Apply →](javascript:alert(1)) |\n`;
  const result = await fetchSource(source, async () => new Response(text));
  assert.equal(result.jobs.length, 1);
  assert.equal(result.jobs[0].description, '');
  assert.equal(result.jobs[0].detailsLimited, true);
  assert.equal(result.jobs[0].company, 'Example Lab');
  assert.equal(result.jobs[0].sourceUrl, 'https://github.com/GodlyDonuts/keryx');
  assert.equal(result.jobs[0].url, 'https://jobs.smartrecruiters.com/ExampleLab/12345');
});
