const uploadInput = document.querySelector('#resume-upload');
const uploadTriggers = document.querySelectorAll('.upload-trigger');
const dropZone = document.querySelector('#drop-zone');
const emptyState = document.querySelector('#empty-state');
const resumeList = document.querySelector('#resume-list');
const resumeCount = document.querySelector('#resume-count');
const toolbar = document.querySelector('#library-toolbar');
const searchInput = document.querySelector('#resume-search');
const sortSelect = document.querySelector('#resume-sort');
const statusMessage = document.querySelector('#status-message');
const dialog = document.querySelector('#document-dialog');
const documentForm = document.querySelector('#document-form');

const DB_NAME = 'syllabus-resumes';
const DB_VERSION = 1;
const STORE_NAME = 'documents';
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const allowedExtensions = ['pdf', 'doc', 'docx'];
const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
let documents = [];

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB']; let size = bytes; let unitIndex = -1;
  do { size /= 1024; unitIndex += 1; } while (size >= 1024 && unitIndex < units.length - 1);
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}
function extension(name) { return name.split('.').pop().toLowerCase(); }
function fileType(file) { return extension(file.name).toUpperCase(); }
function announce(message, type = '') { statusMessage.textContent = message; statusMessage.className = `status-message ${type ? `is-${type}` : ''}`; }
function makeId() { return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`; }

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
}
async function getAllDocuments() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => { const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
}
async function saveDocument(document) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => { const request = db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).put(document); request.onsuccess = () => resolve(document); request.onerror = () => reject(request.error); });
}
async function deleteDocument(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => { const request = db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).delete(id); request.onsuccess = resolve; request.onerror = () => reject(request.error); });
}

function validateFile(file) {
  const fileExtension = extension(file.name);
  if (!allowedExtensions.includes(fileExtension) || (file.type && !allowedTypes.includes(file.type))) return 'Use a PDF, DOC, or DOCX file.';
  if (file.size === 0) return 'The file is empty.';
  if (file.size > MAX_FILE_SIZE) return 'Files must be 10 MB or smaller.';
  return '';
}
function filteredDocuments() {
  const query = searchInput.value.trim().toLowerCase();
  const result = documents.filter((item) => !query || `${item.name} ${item.tags.join(' ')}`.toLowerCase().includes(query));
  return result.sort((a, b) => sortSelect.value === 'name' ? a.name.localeCompare(b.name) : sortSelect.value === 'oldest' ? a.uploadedAt - b.uploadedAt : sortSelect.value === 'size' ? b.size - a.size : b.uploadedAt - a.uploadedAt);
}
function render() {
  const visible = filteredDocuments(); const hasDocuments = documents.length > 0;
  emptyState.hidden = hasDocuments; toolbar.hidden = !hasDocuments; resumeCount.textContent = `${documents.length} ${documents.length === 1 ? 'file' : 'files'}`; resumeList.replaceChildren();
  if (hasDocuments && visible.length === 0) { const noResults = document.createElement('p'); noResults.className = 'no-results'; noResults.textContent = 'No resumes match your search.'; resumeList.append(noResults); }
  visible.forEach((item) => resumeList.append(createCard(item)));
}
function createCard(item) {
  const card = document.createElement('article'); card.className = `resume-card ${item.isDefault ? 'is-default' : ''}`;
  const icon = document.createElement('div'); icon.className = 'resume-file-icon'; icon.textContent = item.type; icon.setAttribute('aria-hidden', 'true');
  const details = document.createElement('div'); details.className = 'resume-details'; const name = document.createElement('h3'); name.textContent = item.name;
  const metadata = document.createElement('p'); metadata.textContent = `${item.type} document · ${formatFileSize(item.size)} · ${new Date(item.uploadedAt).toLocaleDateString()}`;
  const tags = document.createElement('div'); tags.className = 'resume-tags';
  if (item.isDefault) { const badge = document.createElement('span'); badge.className = 'default-badge'; badge.textContent = 'Default'; tags.append(badge); }
  item.tags.forEach((tag) => { const tagElement = document.createElement('span'); tagElement.className = 'resume-tag'; tagElement.textContent = tag; tags.append(tagElement); }); details.append(name, metadata, tags);
  const actions = document.createElement('div'); actions.className = 'resume-actions';
  [['Open', () => openDocument(item)], ['Edit', () => editDocument(item)], ['Delete', () => removeDocument(item)]].forEach(([label, action]) => { const button = document.createElement('button'); button.className = 'text-button'; button.type = 'button'; button.textContent = label; button.addEventListener('click', action); actions.append(button); });
  card.append(icon, details, actions); return card;
}
function editDocument(item) {
  document.querySelector('#document-id').value = item.id; document.querySelector('#document-name').value = item.name; document.querySelector('#document-tags').value = item.tags.join(', '); document.querySelector('#document-default').checked = item.isDefault; dialog.showModal();
}
function openDocument(item) { const url = URL.createObjectURL(item.file); const link = document.createElement('a'); link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
async function removeDocument(item) { if (!window.confirm(`Delete “${item.name}”? This cannot be undone.`)) return; await deleteDocument(item.id); documents = documents.filter((document) => document.id !== item.id); render(); announce('Resume deleted.', 'success'); }
function queueCard(file) {
  const card = document.createElement('article'); card.className = 'resume-card uploading-card'; const icon = document.createElement('div'); icon.className = 'resume-file-icon'; icon.textContent = fileType(file); icon.setAttribute('aria-hidden', 'true');
  const details = document.createElement('div'); details.className = 'resume-details'; const name = document.createElement('h3'); name.textContent = file.name; const message = document.createElement('p'); message.textContent = 'Preparing upload…'; const progress = document.createElement('div'); progress.className = 'upload-progress'; const bar = document.createElement('span'); bar.style.width = '0%'; progress.append(bar); details.append(name, message, progress); card.append(icon, details); resumeList.prepend(card); return { card, bar, message };
}
async function processFiles(files) {
  const invalid = []; const queued = [];
  for (const file of files) { const error = validateFile(file); if (error) invalid.push(`${file.name}: ${error}`); else if (!documents.some((item) => item.name === file.name && item.size === file.size)) queued.push(file); }
  if (invalid.length) announce(invalid.join(' '), 'error');
  if (!queued.length) { if (!invalid.length) announce('Those files are already in your library.', 'error'); return; }
  for (const file of queued) {
    const ui = queueCard(file);
    for (let progress = 10; progress <= 100; progress += 10) { await new Promise((resolve) => setTimeout(resolve, 35)); ui.bar.style.width = `${progress}%`; ui.message.textContent = progress === 100 ? 'Saving…' : `Uploading… ${progress}%`; }
    const item = { id: makeId(), name: file.name, type: fileType(file), size: file.size, tags: [], isDefault: documents.length === 0, uploadedAt: Date.now(), file };
    await saveDocument(item); documents.push(item); ui.card.remove(); render();
  }
  announce(`${queued.length} ${queued.length === 1 ? 'resume' : 'resumes'} added to your library.`, 'success');
}

uploadTriggers.forEach((trigger) => trigger.addEventListener('click', () => uploadInput.click()));
uploadInput.addEventListener('change', () => { processFiles(Array.from(uploadInput.files)); uploadInput.value = ''; });
['dragenter', 'dragover'].forEach((eventName) => dropZone.addEventListener(eventName, (event) => { event.preventDefault(); dropZone.classList.add('is-dragging'); }));
['dragleave', 'drop'].forEach((eventName) => dropZone.addEventListener(eventName, (event) => { event.preventDefault(); dropZone.classList.remove('is-dragging'); }));
dropZone.addEventListener('drop', (event) => processFiles(Array.from(event.dataTransfer.files)));
dropZone.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); uploadInput.click(); } });
searchInput.addEventListener('input', render); sortSelect.addEventListener('change', render);
documentForm.addEventListener('submit', async (event) => {
  event.preventDefault(); const id = document.querySelector('#document-id').value; const item = documents.find((document) => document.id === id); if (!item) return;
  item.name = document.querySelector('#document-name').value.trim(); item.tags = document.querySelector('#document-tags').value.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 10);
  if (document.querySelector('#document-default').checked) documents.forEach((document) => { document.isDefault = document.id === id; }); await Promise.all(documents.map(saveDocument)); dialog.close(); render(); announce('Resume details updated.', 'success');
});
(async function initialize() { try { documents = await getAllDocuments(); render(); } catch (error) { console.error(error); announce('Your browser could not open local storage for resumes.', 'error'); } }());

const APPLICATIONS_KEY = 'syllabus-applications';
const ANSWERS_KEY = 'syllabus-answers';
let applications = readLocal(APPLICATIONS_KEY);
let answers = readLocal(ANSWERS_KEY);
function readLocal(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } }
function writeLocal(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function escapeText(value) { return String(value || ''); }
function prettyDate(value) { if (!value) return 'No deadline'; return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
function daysUntil(value) { if (!value) return Infinity; return Math.ceil((new Date(`${value}T00:00:00`) - new Date(new Date().toDateString())) / 86400000); }

function showView(view) {
  const target = view || 'dashboard';
  document.querySelectorAll('[data-view-panel]').forEach((panel) => { panel.hidden = panel.id !== target; panel.classList.toggle('is-visible', panel.id === target); });
  document.querySelectorAll('[data-view]').forEach((link) => { const active = link.dataset.view === target; link.classList.toggle('is-active', active); if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); });
  if (target === 'dashboard') renderDashboard();
  if (target === 'applications') renderApplications();
  if (target === 'answers') renderAnswers();
}
function renderDashboard() {
  const counts = ['All applications', 'Saved', 'Applied', 'Interviewing'].map((label) => [label, label === 'All applications' ? applications.length : applications.filter((item) => item.status === label).length]);
  document.querySelector('#summary-grid').replaceChildren(...counts.map(([label, count]) => { const card = document.createElement('div'); card.className = 'summary-card'; card.innerHTML = `<strong>${count}</strong><span>${label}</span>`; return card; }));
  const upcoming = applications.filter((item) => item.deadline && daysUntil(item.deadline) >= 0).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4);
  const upcomingList = document.querySelector('#upcoming-list'); upcomingList.replaceChildren();
  if (!upcoming.length) upcomingList.innerHTML = '<p class="empty-inline">No upcoming deadlines yet.</p>';
  upcoming.forEach((item) => { const row = document.createElement('div'); row.className = 'compact-item'; row.innerHTML = `<div><strong>${escapeText(item.company)}</strong><span>${escapeText(item.role)}</span></div><span>${prettyDate(item.deadline)}</span>`; upcomingList.append(row); });
  const activityList = document.querySelector('#activity-list'); activityList.replaceChildren(); const activity = [...applications.map((item) => ({ title: `${item.company} application`, detail: item.status, date: item.createdAt })), ...answers.map((item) => ({ title: 'Saved answer', detail: item.question, date: item.createdAt }))].sort((a, b) => b.date - a.date).slice(0, 4);
  if (!activity.length) activityList.innerHTML = '<p class="empty-inline">Your recent activity will appear here.</p>';
  activity.forEach((item) => { const row = document.createElement('div'); row.className = 'compact-item'; row.innerHTML = `<div><strong>${escapeText(item.title)}</strong><span>${escapeText(item.detail)}</span></div><span>${new Date(item.date).toLocaleDateString()}</span>`; activityList.append(row); });
}
function renderApplications() {
  const query = document.querySelector('#application-search').value.trim().toLowerCase(); const filter = document.querySelector('#application-filter').value; const list = document.querySelector('#applications-list'); list.replaceChildren();
  const visible = applications.filter((item) => (filter === 'all' || item.status === filter) && `${item.company} ${item.role} ${item.notes}`.toLowerCase().includes(query)).sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  if (!visible.length) { list.innerHTML = '<p class="empty-inline">No applications match these filters. Add your first opportunity to get started.</p>'; return; }
  visible.forEach((item) => {
    const card = document.createElement('article'); card.className = 'application-card';
    const content = document.createElement('div'); const heading = document.createElement('h2'); heading.textContent = item.company; const role = document.createElement('p'); role.textContent = item.role; const meta = document.createElement('div'); meta.className = 'card-meta';
    const status = document.createElement('span'); status.className = 'status-pill'; status.dataset.status = item.status; status.textContent = item.status; meta.append(status); const deadline = document.createElement('span'); deadline.className = 'category-pill'; deadline.textContent = item.deadline ? `Due ${prettyDate(item.deadline)}` : 'No deadline'; meta.append(deadline); content.append(heading, role, meta); if (item.notes) { const notes = document.createElement('p'); notes.textContent = item.notes; content.append(notes); }
    const actions = document.createElement('div'); actions.className = 'card-actions'; if (item.link) { const link = document.createElement('a'); link.className = 'text-button'; link.href = item.link; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Open link'; actions.append(link); } const remove = document.createElement('button'); remove.className = 'text-button'; remove.type = 'button'; remove.textContent = 'Delete'; remove.addEventListener('click', () => { if (confirm(`Delete the ${item.company} application?`)) { applications = applications.filter((application) => application.id !== item.id); writeLocal(APPLICATIONS_KEY, applications); renderApplications(); renderDashboard(); } }); actions.append(remove); card.append(content, actions); list.append(card);
  });
}
function renderAnswers() {
  const query = document.querySelector('#answer-search').value.trim().toLowerCase(); const filter = document.querySelector('#answer-filter').value; const list = document.querySelector('#answers-list'); list.replaceChildren();
  const visible = answers.filter((item) => (filter === 'all' || item.category === filter) && `${item.question} ${item.answer}`.toLowerCase().includes(query)).sort((a, b) => b.createdAt - a.createdAt);
  if (!visible.length) { list.innerHTML = '<p class="empty-inline">No saved answers match these filters. Add a response you want to reuse.</p>'; return; }
  visible.forEach((item) => { const card = document.createElement('article'); card.className = 'answer-card'; const heading = document.createElement('h2'); heading.textContent = item.question; const category = document.createElement('span'); category.className = 'category-pill'; category.textContent = item.category; const body = document.createElement('p'); body.className = 'answer-body'; body.textContent = item.answer; const actions = document.createElement('div'); actions.className = 'card-actions'; const copy = document.createElement('button'); copy.className = 'text-button'; copy.type = 'button'; copy.textContent = 'Copy answer'; copy.addEventListener('click', async () => { await navigator.clipboard.writeText(item.answer); copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy answer'; }, 1200); }); const remove = document.createElement('button'); remove.className = 'text-button'; remove.type = 'button'; remove.textContent = 'Delete'; remove.addEventListener('click', () => { if (confirm('Delete this saved answer?')) { answers = answers.filter((answer) => answer.id !== item.id); writeLocal(ANSWERS_KEY, answers); renderAnswers(); renderDashboard(); } }); actions.append(copy, remove); card.append(heading, category, body, actions); list.append(card); });
}
function toggleForm(id, show) { document.querySelector(`#${id}`).hidden = !show; if (show) document.querySelector(`#${id} input, #${id} textarea`).focus(); }

document.querySelectorAll('[data-view]').forEach((link) => link.addEventListener('click', () => { showView(link.dataset.view); }));
document.querySelectorAll('[data-open-view]').forEach((button) => button.addEventListener('click', () => { showView(button.dataset.openView); history.replaceState(null, '', `#${button.dataset.openView}`); if (button.dataset.openView === 'applications') toggleForm('application-form', true); }));
document.querySelector('#new-application-button').addEventListener('click', () => toggleForm('application-form', true));
document.querySelectorAll('#cancel-application, #cancel-application-secondary').forEach((button) => button.addEventListener('click', () => { toggleForm('application-form', false); }));
document.querySelector('#application-search').addEventListener('input', renderApplications); document.querySelector('#application-filter').addEventListener('change', renderApplications);
document.querySelector('#application-form').addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const item = { id: makeId(), company: data.get('company').trim(), role: data.get('role').trim(), status: data.get('status'), deadline: data.get('deadline'), link: data.get('link').trim(), notes: data.get('notes').trim(), createdAt: Date.now() }; applications.push(item); writeLocal(APPLICATIONS_KEY, applications); event.currentTarget.reset(); toggleForm('application-form', false); renderApplications(); renderDashboard(); });
document.querySelector('#new-answer-button').addEventListener('click', () => toggleForm('answer-form', true)); document.querySelectorAll('#cancel-answer, #cancel-answer-secondary').forEach((button) => button.addEventListener('click', () => toggleForm('answer-form', false)));
document.querySelector('#answer-search').addEventListener('input', renderAnswers); document.querySelector('#answer-filter').addEventListener('change', renderAnswers);
document.querySelector('#answer-form').addEventListener('submit', (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); answers.push({ id: makeId(), question: data.get('question').trim(), category: data.get('category'), answer: data.get('answer').trim(), createdAt: Date.now() }); writeLocal(ANSWERS_KEY, answers); event.currentTarget.reset(); toggleForm('answer-form', false); renderAnswers(); renderDashboard(); });
window.addEventListener('hashchange', () => showView(window.location.hash.slice(1) || 'dashboard'));
showView(window.location.hash.slice(1) || 'dashboard');
