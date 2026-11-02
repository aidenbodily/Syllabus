import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerFromForm,
  applicationFromForm,
  daysUntil,
  dueLabel,
  upcomingApplications,
  filterResumes,
  KEYS,
  readRecords,
  safeLink,
  validateResume,
} from '../src/utils/workspace.js';

test('copies same-origin legacy records without writing to legacy keys', () => {
  const saved = JSON.stringify([{ id: 'one', company: 'Example' }]);
  const values = new Map([['syllabus-applications', saved]]);
  const storage = { getItem: (key) => values.get(key) ?? null };
  assert.deepEqual(readRecords(storage, KEYS.applications, 'syllabus-applications'), [
    { id: 'one', company: 'Example' },
  ]);
  assert.equal(values.size, 1);
  assert.equal(values.get('syllabus-applications'), saved);
  values.set(KEYS.applications, '[]');
  assert.deepEqual(readRecords(storage, KEYS.applications, 'syllabus-applications'), []);
});

test('invalid persisted collections fail explicitly without modifying them', () => {
  assert.throws(() => readRecords({ getItem: () => '{invalid' }, 'key'));
  assert.throws(() => readRecords({ getItem: () => '{}' }, 'key'), /list/);
  assert.throws(() => readRecords({ getItem: () => '[null, {"id": "valid"}]' }, 'key'), /records/);
});

test('application form trims fields, preserves identifiers, and rejects unsafe links', () => {
  const data = new FormData();
  data.set('company', ' Example ');
  data.set('role', ' Intern ');
  data.set('status', 'Applied');
  data.set('location', ' Remote ');
  const result = applicationFromForm(data, { id: 'existing', createdAt: 123 });
  assert.equal(result.company, 'Example');
  assert.equal(result.location, 'Remote');
  assert.equal(result.role, 'Intern');
  assert.equal(result.id, 'existing');
  assert.equal(result.createdAt, 123);
  data.set('link', 'javascript:alert(1)');
  assert.throws(() => applicationFromForm(data), /https/);
  data.set('link', 'https://example.com/job');
  data.set('company', '  ');
  assert.throws(() => applicationFromForm(data), /company/);
  data.set('company', 'Example');
  data.set('deadline', '2026-02-31');
  assert.throws(() => applicationFromForm(data), /deadline/);
});

test('only http and https URLs can be opened from stored records', () => {
  assert.equal(safeLink('https://example.com'), 'https://example.com/');
  for (const link of ['javascript:alert(1)', 'data:text/html,test', '/relative', 'bad'])
    assert.equal(safeLink(link), '');
});

test('answer form rejects blank responses and unknown categories', () => {
  const data = new FormData();
  data.set('question', 'Tell us about yourself');
  data.set('category', 'About me');
  assert.throws(() => answerFromForm(data), /question and answer/);
  data.set('answer', ' Synthetic response ');
  assert.equal(answerFromForm(data).answer, 'Synthetic response');
  data.set('category', 'unknown');
  assert.throws(() => answerFromForm(data), /category/);
});

test('resume validation checks extensions, MIME type, emptiness, and 10 MB boundary', () => {
  assert.equal(
    validateResume({ name: 'resume.PDF', type: 'application/pdf', size: 10 * 1024 * 1024 }),
    '',
  );
  assert.equal(validateResume({ name: 'resume.docx', type: '', size: 200 }), '');
  assert.match(validateResume({ name: 'resume.pdf', type: 'text/html', size: 200 }), /PDF/);
  assert.match(validateResume({ name: 'resume.txt', type: 'text/plain', size: 200 }), /PDF/);
  assert.match(validateResume({ name: 'resume.pdf', type: 'application/pdf', size: 0 }), /empty/);
  assert.match(
    validateResume({ name: 'resume.pdf', type: 'application/pdf', size: 10 * 1024 * 1024 + 1 }),
    /10 MB/,
  );
});

test('resume filtering matches tags and sorting never mutates the source list', () => {
  const records = [
    { name: 'B.pdf', tags: ['React'], uploadedAt: 1, size: 200 },
    { name: 'A.pdf', tags: [], uploadedAt: 2, size: 100 },
  ];
  assert.deepEqual(filterResumes(records, ' react ', 'newest'), [records[0]]);
  assert.equal(filterResumes(records, '', 'name')[0].name, 'A.pdf');
  assert.equal(filterResumes(records, '', 'size')[0].size, 200);
  assert.equal(records[0].name, 'B.pdf');
});

test('deadlines count whole calendar days from today', () => {
  const today = new Date(2026, 10, 2, 23, 30); // late evening, local time
  assert.equal(daysUntil('2026-11-02', today), 0);
  assert.equal(daysUntil('2026-11-03', today), 1);
  assert.equal(daysUntil('2026-10-30', today), -3);
  assert.equal(daysUntil('', today), Infinity);
  assert.equal(dueLabel('2026-11-02', today), 'Today');
  assert.equal(dueLabel('2026-11-03', today), 'Tomorrow');
});

test('upcoming applications skip past, undated, and rejected roles, soonest first', () => {
  const today = new Date(2026, 10, 2);
  const records = [
    { id: 'later', deadline: '2026-11-20', status: 'Saved' },
    { id: 'past', deadline: '2026-11-01', status: 'Saved' },
    { id: 'undated', deadline: '', status: 'Applied' },
    { id: 'rejected', deadline: '2026-11-05', status: 'Rejected' },
    { id: 'today', deadline: '2026-11-02', status: 'Interviewing' },
  ];
  assert.deepEqual(
    upcomingApplications(records, today).map((item) => item.id),
    ['today', 'later'],
  );
});
