import { test, expect } from '@playwright/test';

async function mockFirebase(page) {
  await page.route('**/mock-resume.pdf', (route) =>
    route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4\nSynthetic resume\n%%EOF' }),
  );
  await page.route('**/src/services/firebase.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
    const uid = 'test-user';
    let watcher;
    let applications = JSON.parse(localStorage.getItem('mock-applications') || '[]');
    let answers = JSON.parse(localStorage.getItem('mock-answers') || '[]');
    let resumes = JSON.parse(localStorage.getItem('mock-resumes') || '[]');
    const persist = () => {
      localStorage.setItem('mock-applications', JSON.stringify(applications));
      localStorage.setItem('mock-answers', JSON.stringify(answers));
      localStorage.setItem('mock-resumes', JSON.stringify(resumes));
    };
    export const watchUser = (callback) => { watcher = callback; callback({ uid, email: 'test@example.com' }); return () => {}; };
    export const signIn = async () => watcher?.({ uid, email: 'test@example.com' });
    export const logOut = async () => watcher?.(null);
    export const listUserRecords = async (_, name) => name === 'applications' ? applications : answers;
    export const replaceUserRecords = async (_, name, next) => { if (name === 'applications') applications = next; else answers = next; persist(); };
    export const listCloudResumes = async () => resumes;
    export const saveCloudResumes = async (_, next) => { resumes = next; persist(); };
    export const deleteCloudResume = async (_, item) => { resumes = resumes.filter((record) => record.id !== item.id); persist(); };
    export const uploadCloudResume = async (_, item, progress) => { progress(100); const { file, ...metadata } = item; resumes.push({ ...metadata, url: 'http://127.0.0.1:5174/mock-resume.pdf', storagePath: 'mock/' + item.id }); persist(); return resumes.at(-1); };
  `,
    }),
  );
}

test.beforeEach(async ({ page }) => {
  await mockFirebase(page);
});

test('applications create, validate, edit, search, persist, and update dashboard', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Add application', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Company').fill('<Example Company>');
  await dialog.getByLabel('Role', { exact: true }).fill('Frontend Intern');
  await dialog.getByLabel('Stage', { exact: true }).selectOption('Applied');
  await dialog.getByLabel('Deadline').fill('2099-06-01');
  await dialog.getByLabel('Location').fill('Remote');
  await dialog.getByLabel('Job link').fill('javascript:alert(1)');
  await dialog.getByRole('button', { name: 'Save application' }).click();
  await expect(dialog.getByRole('alert')).toContainText('http');
  await dialog.getByLabel('Job link').fill('https://example.com/intern');
  await dialog.getByLabel('Notes').fill('Synthetic test application');
  await dialog.getByRole('button', { name: 'Save application' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('heading', { name: '<Example Company>' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Due next' })).toBeVisible();
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Remote' })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Open job link for <Example Company>' }),
  ).toHaveAttribute('href', 'https://example.com/intern');
  await page.getByRole('button', { name: 'Edit <Example Company>' }).click();
  await dialog.getByLabel('Stage', { exact: true }).selectOption('Interviewing');
  await dialog.getByRole('button', { name: 'Save application' }).click();
  await page.getByLabel('Filter by stage').selectOption('Applied');
  await expect(page.getByRole('heading', { name: 'No matching applications' })).toBeVisible();
  await page.getByLabel('Filter by stage').selectOption('Interviewing');
  await page.getByLabel('Stage for <Example Company>').selectOption('Offer');
  await expect(page.getByRole('status')).toContainText('moved to Offer');
  await page.getByLabel('Filter by stage').selectOption('all');
  await page.reload();
  await expect(page.getByLabel('Stage for <Example Company>')).toHaveValue('Offer');
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.locator('.metric').filter({ hasText: 'Offers' })).toContainText('1');
  await page.getByRole('button', { name: 'Review <Example Company>' }).click();
  page.on('dialog', (confirm) => confirm.accept());
  await dialog.getByRole('button', { name: 'Delete <Example Company>' }).click();
  await expect(page.getByRole('heading', { name: 'No deadlines ahead' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Could not save');
  expect(errors).toEqual([]);
});

test('answers create, edit, filter, copy, and delete', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#answers');
  await page.getByRole('button', { name: 'Add answer', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Question', { exact: true }).fill('Why this role?');
  await dialog.getByLabel('Category').selectOption('Technical');
  await dialog.getByLabel('Answer', { exact: true }).fill('I enjoy building accessible tools.');
  await dialog.getByRole('button', { name: 'Save answer' }).click();
  await page.getByRole('button', { name: 'Edit Why this role?' }).click();
  await dialog.getByLabel('Answer', { exact: true }).fill('Edited synthetic answer.');
  await dialog.getByRole('button', { name: 'Save answer' }).click();
  await page.getByRole('button', { name: 'Copy answer', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Edited synthetic answer.',
  );
  await page.reload();
  await page.getByLabel('Search answers').fill('missing');
  await expect(page.getByRole('heading', { name: 'No matching answers' })).toBeVisible();
  await page.getByLabel('Search answers').clear();
  await page.getByLabel('Filter by category').selectOption('Technical');
  await expect(page.getByText('Edited synthetic answer.', { exact: true })).toBeVisible();
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete Why this role?' }).click();
  await expect(page.getByRole('heading', { name: 'Find your words once' })).toBeVisible();
});

test('cloud resume files validate, persist, edit, download, avoid duplicates, and delete', async ({
  page,
}) => {
  await page.goto('/#resumes');
  await expect(page.getByRole('button', { name: 'Upload resume', exact: true })).toBeEnabled();
  const files = page.getByLabel('Resume files');
  const pdf = {
    name: 'sample-resume.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\nSynthetic resume fixture\n%%EOF'),
  };
  await files.setInputFiles({
    name: 'invalid.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Invalid'),
  });
  await expect(page.getByRole('alert')).toContainText('Use a PDF');
  await files.setInputFiles(pdf);
  await expect(page.getByRole('heading', { name: pdf.name, exact: true })).toBeVisible();
  await files.setInputFiles(pdf);
  await expect(page.getByRole('status')).toContainText('already in your library');
  await page.reload();
  await expect(page.getByRole('heading', { name: pdf.name, exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Edit ${pdf.name}` }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Display name').fill('Frontend Resume');
  await dialog.getByLabel('Tags (comma separated)').fill('React, frontend');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await page.getByLabel('Search resumes').fill('react');
  await expect(page.getByRole('heading', { name: 'Frontend Resume', exact: true })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download Frontend Resume', exact: true }).click();
  expect((await download).suggestedFilename()).toBe(pdf.name);
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete Frontend Resume', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No resumes yet' })).toBeVisible();
});

test('recommendations save once to the cloud application collection', async ({ page }) => {
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('react');
  await page.getByRole('button', { name: /Save role.*Northstar Labs/ }).click();
  await expect(page.getByRole('button', { name: 'Saved to applications' })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole('button', { name: /Saved to applications/ })).toHaveCount(1);
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Northstar Labs', exact: true })).toBeVisible();
});

test('all screens fit a phone and navigation supports history', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  for (const name of ['Applications', 'Answer library', 'Resumes', 'Discover', 'Overview']) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.getByRole('dialog');
    await menu.getByRole('link', { name, exact: true }).click();
    await expect(menu).not.toBeVisible();
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(menu.getByRole('link', { name, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.keyboard.press('Escape');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Discover your next step' })).toBeVisible();
  await page.screenshot({ path: 'test-results/recommendations-mobile.png', fullPage: true });
});

// Exercise the cloud UI with an in-memory service; this makes no requests or
// writes to the live Firebase project, but verifies auth, retries, and switching.
test('cloud library switches accounts, reports errors, and retries', async ({ page }) => {
  await page.route('**/src/services/firebase.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
    let watcher;
    let items = [{ id: 'cloud-one', name: 'Cloud Resume.pdf', type: 'PDF', size: 1024, tags: [], uploadedAt: Date.now(), isDefault: true, url: 'https://example.com/resume.pdf', storagePath: 'mock/path' }];
    export const watchUser = (callback) => { watcher = callback; callback(null); return () => {}; };
    export const signIn = async () => watcher({ uid: 'test-user', email: 'test@example.com' });
    export const logOut = async () => watcher(null);
    export const listUserRecords = async () => [];
    export const replaceUserRecords = async () => {};
    export const listCloudResumes = async () => { if (localStorage.getItem('mock-cloud-error')) throw new Error('offline'); return items; };
    export const saveCloudResumes = async (_, next) => { items = next; };
    export const deleteCloudResume = async (_, item) => { items = items.filter((record) => record.id !== item.id); };
    export const uploadCloudResume = async (_, item, progress) => { progress(100); const { file, ...metadata } = item; const saved = { ...metadata, url: 'https://example.com/resume.pdf', storagePath: 'mock/new' }; items.push(saved); return saved; };
  `,
    }),
  );
  await page.goto('/#resumes');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeEnabled();
  await page.evaluate(() => localStorage.setItem('mock-cloud-error', 'yes'));
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not load resumes' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Upload resume', exact: true })).toBeDisabled();
  await page.evaluate(() => localStorage.removeItem('mock-cloud-error'));
  await page.getByRole('button', { name: 'Reload resumes' }).click();
  await expect(page.getByRole('heading', { name: 'Cloud Resume.pdf' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Cloud Resume.pdf' }).click();
  await page.getByRole('dialog').getByLabel('Display name').fill('Updated cloud resume');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { name: 'Updated cloud resume' })).toBeVisible();
  await page.getByLabel('Resume files').setInputFiles({
    name: 'cloud-upload.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\nMock cloud test'),
  });
  await expect(page.getByRole('heading', { name: 'cloud-upload.pdf' })).toBeVisible();
  page.on('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete cloud-upload.pdf', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'cloud-upload.pdf' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Make your next move with confidence.' }),
  ).toBeVisible();
});

test('batch drop uploads keep exactly one default resume across reloads', async ({ page }) => {
  await page.goto('/#resumes');
  await expect(page.getByRole('button', { name: 'Upload resume', exact: true })).toBeEnabled();
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['%PDF first'], 'one.pdf', { type: 'application/pdf' }));
    transfer.items.add(new File(['%PDF second'], 'two.pdf', { type: 'application/pdf' }));
    return transfer;
  });
  await page
    .getByRole('region', { name: 'Drop resumes here' })
    .dispatchEvent('drop', { dataTransfer: data });
  await expect(page.getByRole('heading', { name: 'two.pdf', exact: true })).toBeVisible();
  await expect(page.getByText('Default resume', { exact: true })).toHaveCount(1);
  await page.getByRole('button', { name: 'Edit two.pdf' }).click();
  await page.getByRole('dialog').getByLabel('Use as my default resume').check();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(
    page
      .locator('article')
      .filter({ has: page.getByRole('heading', { name: 'two.pdf', exact: true }) })
      .getByText('Default resume', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Default resume', { exact: true })).toHaveCount(1);
  await page.reload();
  await expect(
    page
      .locator('article')
      .filter({ has: page.getByRole('heading', { name: 'two.pdf', exact: true }) })
      .getByText('Default resume', { exact: true }),
  ).toBeVisible();
  await page.getByLabel('Sort resumes').selectOption('name');
  await expect(page.locator('article h2').first()).toHaveText('one.pdf');
});

test('signed-out users cannot access the workspace', async ({ page }) => {
  await page.unroute('**/src/services/firebase.js*');
  await page.route('**/src/services/firebase.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
        export const watchUser = (callback) => { callback(null); return () => {}; };
        export const signIn = async () => {};
        export const logOut = async () => {};
      `,
    }),
  );
  await page.goto('/#applications');
  await expect(
    page.getByRole('heading', { name: 'Make your next move with confidence.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
});

test('theme starts light, toggles to dark, and is remembered after reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' }); // the system setting is ignored
  await page.goto('/');
  const html = page.locator('html');
  const toggle = page.getByRole('button', { name: 'Dark mode' });
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    'rgb(18, 21, 33)',
  );
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
});
