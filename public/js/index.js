const uploadInput = document.querySelector('#resume-upload');
const uploadTriggers = document.querySelectorAll('.upload-trigger');
const emptyState = document.querySelector('#empty-state');
const resumeList = document.querySelector('#resume-list');
const resumeCount = document.querySelector('.resume-count');

const selectedResumes = [];

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;

  const units = ['KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = -1;

  do {
    size /= 1024;
    unitIndex += 1;
  } while (size >= 1024 && unitIndex < units.length - 1);

  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

function getFileType(file) {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return 'PDF document';
  }

  return 'Word document';
}

function renderResumes() {
  const hasResumes = selectedResumes.length > 0;
  emptyState.hidden = hasResumes;
  resumeList.replaceChildren();
  resumeCount.textContent = `${selectedResumes.length} ${selectedResumes.length === 1 ? 'file' : 'files'}`;

  selectedResumes.forEach((file, index) => {
    const card = document.createElement('article');
    card.className = 'resume-card';

    const icon = document.createElement('div');
    icon.className = 'resume-file-icon';
    icon.textContent = file.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'DOC';
    icon.setAttribute('aria-hidden', 'true');

    const details = document.createElement('div');
    details.className = 'resume-details';

    const name = document.createElement('h3');
    name.textContent = file.name;

    const metadata = document.createElement('p');
    metadata.textContent = `${getFileType(file)} · ${formatFileSize(file.size)}`;

    const removeButton = document.createElement('button');
    removeButton.className = 'remove-button';
    removeButton.type = 'button';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => {
      selectedResumes.splice(index, 1);
      renderResumes();
    });

    details.append(name, metadata);
    card.append(icon, details, removeButton);
    resumeList.append(card);
  });
}

uploadTriggers.forEach((trigger) => {
  trigger.addEventListener('click', () => uploadInput.click());
});

uploadInput.addEventListener('change', () => {
  const newFiles = Array.from(uploadInput.files);

  newFiles.forEach((file) => {
    const alreadyAdded = selectedResumes.some(
      (resume) => resume.name === file.name && resume.size === file.size && resume.lastModified === file.lastModified,
    );

    if (!alreadyAdded) selectedResumes.push(file);
  });

  renderResumes();
  uploadInput.value = '';
});
