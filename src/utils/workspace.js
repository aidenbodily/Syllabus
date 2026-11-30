export const STATUSES = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'];
export const CATEGORIES = ['About me', 'Experience', 'Behavioral', 'Technical', 'Other'];
export const FOLLOW_UP_STATUSES = ['Interviewing', 'Offer', 'Rejected'];
export const TEMPLATE_TYPES = ['Follow-up', 'Interview thank-you'];

// Separate keys let the React app start with a COPY of same-origin legacy data.
// All subsequent edits affect only React's keys, leaving the HTML app's data alone.
export function safeLink(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function applicationFromForm(data, existing = {}) {
  const company = String(data.get('company') || '').trim();
  const role = String(data.get('role') || '').trim();
  const link = String(data.get('link') || '').trim();
  const location = String(data.get('location') || '').trim();
  const deadline = String(data.get('deadline') || '');
  const status = data.get('status');
  if (!company || !role) throw new Error('Enter a company and role.');
  if (!STATUSES.includes(status)) throw new Error('Choose a valid application status.');
  if (link && !safeLink(link)) throw new Error('Use an http:// or https:// job link.');
  if (
    deadline &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
      !Number.isFinite(Date.parse(`${deadline}T00:00:00Z`)) ||
      new Date(`${deadline}T00:00:00Z`).toISOString().slice(0, 10) !== deadline)
  ) {
    throw new Error('Choose a valid deadline.');
  }
  const interviewAt = String(data.get('interviewAt') || '');
  if (interviewAt && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(interviewAt)) {
    throw new Error('Choose a valid interview date and time.');
  }
  const interviewEvent = interviewAt
    ? {
        id: existing.calendarEvents?.[0]?.id || crypto.randomUUID(),
        title: `Interview: ${role} at ${company}`,
        start: interviewAt,
        duration: Math.min(480, Math.max(15, Number(data.get('interviewDuration') || 45))),
        location: String(data.get('interviewLocation') || '').trim().slice(0, 160),
        notes: String(data.get('interviewNotes') || '').trim().slice(0, 500),
      }
    : null;
  return {
    ...existing,
    id: existing.id || crypto.randomUUID(),
    company: company.slice(0, 80),
    role: role.slice(0, 120),
    status,
    emailFollowUp: status === existing.status ? Boolean(existing.emailFollowUp) : false,
    deadline,
    location: location.slice(0, 80),
    link,
    notes: String(data.get('notes') || '')
      .trim()
      .slice(0, 500),
    interviewAt,
    interviewDuration: interviewEvent?.duration || 45,
    interviewLocation: String(data.get('interviewLocation') || '').trim().slice(0, 160),
    interviewNotes: String(data.get('interviewNotes') || '').trim().slice(0, 500),
    calendarEvents: interviewEvent
      ? [interviewEvent, ...(existing.calendarEvents || []).slice(1)]
      : (existing.calendarEvents || []).slice(1),
    createdAt: existing.createdAt || Date.now(),
  };
}

export function templateFromForm(data, existing = {}) {
  const name = String(data.get('name') || '').trim();
  const type = String(data.get('type') || '');
  const subject = String(data.get('subject') || '').trim();
  const body = String(data.get('body') || '').trim();
  if (!name || !subject || !body) throw new Error('Enter a name, subject, and email body.');
  if (!TEMPLATE_TYPES.includes(type)) throw new Error('Choose a valid template type.');
  return {
    ...existing,
    id: existing.id || crypto.randomUUID(),
    name: name.slice(0, 100),
    type,
    subject: subject.slice(0, 180),
    body: body.slice(0, 5000),
    createdAt: existing.createdAt || Date.now(),
    updatedAt: Date.now(),
  };
}

export function interpolateTemplate(value, application) {
  const replacements = {
    company: application.company || '',
    role: application.role || '',
    location: application.location || '',
    status: application.status || '',
  };
  return String(value || '').replace(/\{\{\s*(company|role|location|status)\s*\}\}/gi, (_, key) => replacements[key.toLowerCase()]);
}

export function analyticsForApplications(applications) {
  const total = applications.length;
  const responded = applications.filter((item) => ['Interviewing', 'Offer', 'Rejected'].includes(item.status)).length;
  const interviews = applications.filter((item) => item.status === 'Interviewing').length;
  const offers = applications.filter((item) => item.status === 'Offer').length;
  const rate = (value) => (total ? Math.round((value / total) * 100) : 0);
  return {
    total,
    responded,
    interviews,
    offers,
    responseRate: rate(responded),
    interviewRate: rate(interviews),
    offerRate: rate(offers),
  };
}

export function calendarDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

export function applicationCalendarEvents(application) {
  if (Array.isArray(application.calendarEvents)) return application.calendarEvents;
  if (!application.interviewAt) return [];
  return [
    {
      id: `${application.id}-interview`,
      title: `Interview: ${application.role} at ${application.company}`,
      start: application.interviewAt,
      duration: application.interviewDuration || 45,
      location: application.interviewLocation || '',
      notes: application.interviewNotes || '',
    },
  ];
}

export function calendarEventEnd(event) {
  const start = new Date(event.start);
  if (Number.isNaN(start.getTime())) return '';
  return new Date(start.getTime() + (event.duration || 45) * 60000).toISOString().slice(0, 16);
}

export function calendarEventForApplication(application) {
  const event = applicationCalendarEvents(application)[0];
  if (!event) return null;
  const start = new Date(event.start);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + (event.duration || 45) * 60000);
  const escape = (value) => String(value || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Syllabus//Interview//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@syllabus`,
    `DTSTAMP:${calendarDate(new Date())}`,
    `DTSTART:${calendarDate(start)}`,
    `DTEND:${calendarDate(end)}`,
    `SUMMARY:${escape(event.title)}`,
    event.location ? `LOCATION:${escape(event.location)}` : '',
    event.notes ? `DESCRIPTION:${escape(event.notes)}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Interview reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
}

export function answerFromForm(data, existing = {}) {
  const question = String(data.get('question') || '').trim();
  const answer = String(data.get('answer') || '').trim();
  const category = data.get('category');
  if (!question || !answer) throw new Error('Enter both a question and answer.');
  if (!CATEGORIES.includes(category)) throw new Error('Choose a valid answer category.');
  return {
    ...existing,
    id: existing.id || crypto.randomUUID(),
    question: question.slice(0, 180),
    answer: answer.slice(0, 3000),
    category,
    createdAt: existing.createdAt || Date.now(),
  };
}

export function prettyDate(value) {
  if (!value) return 'No deadline';
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? 'No date'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

// Whole days from `today` (local calendar date) to a YYYY-MM-DD deadline.
export function daysUntil(deadline, today = new Date()) {
  if (!deadline) return Infinity;
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.parse(`${deadline}T00:00:00Z`) - start) / 86400000);
}

export function dateLabel(value, options = { month: 'short', day: 'numeric' }) {
  if (!value) return 'No deadline';
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, options);
}

export function dateTimeLabel(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function dueLabel(deadline, today = new Date()) {
  const days = daysUntil(deadline, today);
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : dateLabel(deadline);
}

// Open applications with a deadline today or later, soonest first.
export function upcomingApplications(applications, today = new Date()) {
  return applications
    .filter(
      (item) => item.deadline && item.status !== 'Rejected' && daysUntil(item.deadline, today) >= 0,
    )
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}

export function needsAttention(application, today = new Date()) {
  const deadlineDays = application.deadline ? daysUntil(application.deadline, today) : Infinity;
  return (
    (application.status !== 'Rejected' && deadlineDays <= 7) ||
    (FOLLOW_UP_STATUSES.includes(application.status) && Boolean(application.emailFollowUp))
  );
}

export function validateResume(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  const types = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];
  if (!['pdf', 'doc', 'docx'].includes(extension) || (file.type && !types.includes(file.type)))
    return 'Use a PDF, DOC, or DOCX file.';
  if (!file.size) return 'The file is empty.';
  if (file.size > 10 * 1024 * 1024) return 'Files must be 10 MB or smaller.';
  return '';
}

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function filterResumes(documents, query, sort) {
  return documents
    .filter((item) =>
      `${item.name} ${(item.tags || []).join(' ')}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'oldest'
          ? a.uploadedAt - b.uploadedAt
          : sort === 'size'
            ? b.size - a.size
            : b.uploadedAt - a.uploadedAt,
    );
}
