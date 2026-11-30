export const STATUSES = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected'];
export const CATEGORIES = ['About me', 'Experience', 'Behavioral', 'Technical', 'Other'];
export const FOLLOW_UP_STATUSES = ['Interviewing', 'Offer', 'Rejected'];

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
    createdAt: existing.createdAt || Date.now(),
  };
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
