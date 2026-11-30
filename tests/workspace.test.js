import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerFromForm,
  analyticsForApplications,
  applicationFromForm,
  calendarEventForApplication,
  daysUntil,
  dueLabel,
  upcomingApplications,
  filterResumes,
  needsAttention,
  interpolateTemplate,
  safeLink,
  templateFromForm,
  validateResume,
} from '../src/utils/workspace.js';
import { stampChangedRecords } from '../src/hooks/useRecords.js';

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

test('application form preserves follow-up only when the stage is unchanged', () => {
  const data = new FormData();
  data.set('company', 'Example Company');
  data.set('role', 'Frontend Intern');
  data.set('status', 'Interviewing');

  assert.equal(
    applicationFromForm(data, { id: 'existing', status: 'Interviewing', emailFollowUp: true })
      .emailFollowUp,
    true,
  );
  assert.equal(
    applicationFromForm(data, { id: 'existing', status: 'Applied', emailFollowUp: true })
      .emailFollowUp,
    false,
  );
});

test('record saves stamp changed and new records without touching unchanged records', () => {
  const previous = [{ id: 'one', company: 'One', updatedAt: 10 }];
  const next = [{ id: 'one', company: 'Updated' }, { id: 'two', company: 'Two' }];
  const stamped = stampChangedRecords(next, previous);

  assert.equal(stamped[0].company, 'Updated');
  assert.equal(typeof stamped[0].updatedAt, 'number');
  assert.equal(stamped[1].company, 'Two');
  assert.equal(typeof stamped[1].updatedAt, 'number');
});

test('needs attention includes imminent deadlines and checked follow-ups', () => {
  const today = new Date(2026, 10, 30);
  assert.equal(needsAttention({ status: 'Applied', deadline: '2026-12-05' }, today), true);
  assert.equal(needsAttention({ status: 'Interviewing', emailFollowUp: true }, today), true);
  assert.equal(needsAttention({ status: 'Rejected', deadline: '2026-12-01' }, today), false);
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

test('email templates validate fields and replace application placeholders', () => {
  const data = new FormData();
  data.set('name', 'Interview thanks');
  data.set('type', 'Interview thank-you');
  data.set('subject', 'Thanks for meeting at {{company}}');
  data.set('body', 'Hello {{role}} candidate at {{company}} in {{location}}.');
  const template = templateFromForm(data);
  assert.equal(template.type, 'Interview thank-you');
  assert.equal(
    interpolateTemplate(template.body, { company: 'Example', role: 'Engineering', location: 'Remote' }),
    'Hello Engineering candidate at Example in Remote.',
  );
  data.set('type', 'Invalid');
  assert.throws(() => templateFromForm(data), /template type/);
});

test('application analytics calculate response, interview, and offer rates', () => {
  const values = analyticsForApplications([
    { status: 'Applied' },
    { status: 'Interviewing' },
    { status: 'Offer' },
    { status: 'Rejected' },
  ]);
  assert.deepEqual(
    { response: values.responseRate, interview: values.interviewRate, offer: values.offerRate },
    { response: 75, interview: 25, offer: 25 },
  );
  assert.equal(analyticsForApplications([]).offerRate, 0);
});

test('calendar events include interview timing, location, and a reminder', () => {
  const event = calendarEventForApplication({
    id: 'one', company: 'Example', role: 'Engineering Intern', interviewAt: '2026-12-01T10:00', interviewDuration: 60,
    interviewLocation: 'Video call', interviewNotes: 'Meet the team',
  });
  assert.match(event, /DTSTART:20261201T100000/);
  assert.match(event, /DTEND:20261201T110000/);
  assert.match(event, /LOCATION:Video call/);
  assert.match(event, /TRIGGER:-PT30M/);
  assert.equal(calendarEventForApplication({}), null);
});
