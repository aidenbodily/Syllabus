const form = document.querySelector('#application-form');
const showFormButton = document.querySelector('#show-form');
const applicationList = document.querySelector('#application-list');
const applicationCount = document.querySelector('#application-count');

showFormButton.addEventListener('click', () => {
  form.hidden = !form.hidden;
  showFormButton.textContent = form.hidden ? 'Add application' : 'Close form';
});

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const company = document.querySelector('#company-name').value.trim();
  const role = document.querySelector('#role-name').value.trim();
  if (!company || !role) return;

  const row = document.createElement('article');
  row.className = 'application-row';

  const companySection = document.createElement('div');
  companySection.className = 'application-company';

  const companyMark = document.createElement('span');
  companyMark.className = 'company-mark';
  companyMark.setAttribute('aria-hidden', 'true');
  companyMark.textContent = company.charAt(0).toUpperCase();

  const details = document.createElement('div');
  const companyHeading = document.createElement('h3');
  companyHeading.textContent = company;
  const roleText = document.createElement('p');
  roleText.textContent = role;
  details.append(companyHeading, roleText);
  companySection.append(companyMark, details);

  const date = document.createElement('p');
  date.className = 'application-date';
  date.textContent = 'Not set';

  const statusLabel = document.createElement('label');
  statusLabel.className = 'status-control';
  const hiddenLabel = document.createElement('span');
  hiddenLabel.className = 'visually-hidden';
  hiddenLabel.textContent = `Status for ${company}`;
  const statusSelect = document.createElement('select');
  ['Interested', 'Applied', 'Interview', 'Offer', 'Rejected'].forEach((status) => {
    const option = document.createElement('option');
    option.textContent = status;
    statusSelect.append(option);
  });
  statusLabel.append(hiddenLabel, statusSelect);
  row.append(companySection, date, statusLabel);

  applicationList.append(row);
  applicationCount.textContent = `${applicationList.children.length} applications`;
  form.reset();
  form.hidden = true;
  showFormButton.textContent = 'Add application';
});
