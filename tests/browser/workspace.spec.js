import { test, expect } from '@playwright/test';
import { jobSearchResponse } from '../fixtures/jobSearch.js';
import { mockFirebase } from '../fixtures/mockFirebase.js';

test.beforeEach(async ({ page }) => {
  await mockFirebase(page);
  await page.route('**/api/jobs?**', (route) => route.fulfill({ json: jobSearchResponse }));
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
  const followUp = page.getByLabel('Follow up Email for <Example Company>');
  await expect(followUp).toBeVisible();
  await followUp.click();
  await expect(followUp).toBeChecked();
  await page.getByLabel('Stage for <Example Company>').selectOption('Offer');
  await expect(page.getByRole('status')).toContainText('moved to Offer');
  await page.getByLabel('Filter by stage').selectOption('all');
  await expect(page.getByLabel('Follow up Email for <Example Company>')).not.toBeChecked();
  await page.getByLabel('Follow up Email for <Example Company>').click();
  await page.getByLabel('Stage for <Example Company>').selectOption('Rejected');
  await expect(page.getByLabel('Follow up Email for <Example Company>')).not.toBeChecked();
  await page.getByLabel('Stage for <Example Company>').selectOption('Applied');
  await expect(page.getByLabel('Follow up Email for <Example Company>')).toHaveCount(0);
  await page.getByLabel('Stage for <Example Company>').selectOption('Offer');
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

test('application conflicts preserve the open form and show a recovery message', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'mock-applications',
      JSON.stringify([
        {
          id: 'conflict-app',
          company: 'Conflict Company',
          role: 'Product Intern',
          status: 'Interviewing',
          deadline: '',
          location: 'Remote',
          link: '',
          notes: 'Original notes',
        },
      ]),
    );
  });
  await page.goto('/#applications');
  await page.getByRole('button', { name: 'Edit Conflict Company' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Notes').fill('Unsaved notes from this tab');
  await page.evaluate(() => localStorage.setItem('mock-record-conflict', 'yes'));
  await dialog.getByRole('button', { name: 'Save application' }).click();
  await expect(dialog.getByRole('alert')).toContainText('changed in another tab');
  await expect(dialog.getByLabel('Notes')).toHaveValue('Unsaved notes from this tab');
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

test('interviews export to a calendar and email templates create copyable drafts', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#templates');
  await page.getByRole('button', { name: 'Add template' }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel('Template name').fill('Interview thanks');
  await dialog.getByLabel('Type').selectOption('Interview thank-you');
  await dialog.getByLabel('Subject').fill('Thank you, {{company}}');
  await dialog.getByLabel('Body').fill('Thank you for meeting about {{role}}.');
  await dialog.getByRole('button', { name: 'Save template' }).click();
  await expect(page.getByRole('heading', { name: 'Interview thanks' })).toBeVisible();

  await page.goto('/#applications');
  await page.getByRole('button', { name: 'Add application', exact: true }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Company').fill('Calendar Company');
  await dialog.getByLabel('Role', { exact: true }).fill('Design Intern');
  await dialog.getByLabel('Stage', { exact: true }).selectOption('Interviewing');
  await dialog.getByLabel('Interview date and time').fill('2099-06-01T10:00');
  await dialog.getByRole('button', { name: 'Save application' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Add Calendar Company interview to calendar' }).click();
  expect((await download).suggestedFilename()).toContain('interview.ics');
  await page.getByRole('button', { name: 'Draft email for Calendar Company' }).click();
  dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Subject')).toHaveValue('Thank you, Calendar Company');
  await dialog.getByRole('button', { name: 'Copy email' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Design Intern');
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
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await page.getByRole('button', { name: /Save role.*Northstar Labs/ }).click();
  await expect(page.getByRole('button', { name: 'Saved to applications' })).toBeDisabled();
  await page.reload();
  await page.getByLabel('Search opportunities').fill('react');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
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
  await expect(page.getByRole('heading', { name: 'Search jobs' })).toBeVisible();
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

test('job search submits user filters, attributes results and fits a phone in both themes', async ({
  page,
}) => {
  const requests = [];
  await page.route('**/api/jobs?**', (route) => {
    requests.push(new URL(route.request().url()));
    return route.fulfill({
      json: {
        ...jobSearchResponse,
        sources: [
          ...jobSearchResponse.sources,
          { id: 'offline', label: 'Demo unavailable board', status: 'unavailable', count: 0 },
        ],
      },
    });
  });
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('software react');
  await page.getByLabel('Location', { exact: true }).fill('United States');
  await page.getByText('Search options', { exact: true }).click();
  await page.getByLabel('Remote only').check();
  await page.getByLabel('Experience').selectOption('internship');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
  await expect(page.getByText('Undergraduate eligible', { exact: true })).toBeVisible();
  await expect(page.locator('.job-match-reason')).toHaveText(
    'Undergraduate internship prioritized',
  );
  expect(requests[0].searchParams.get('query')).toBe('software react');
  expect(requests[0].searchParams.get('remote')).toBe('true');
  expect(requests[0].searchParams.get('level')).toBe('internship');
  expect(requests[0].searchParams.get('region')).toBe('us');
  await expect(page.locator('.opportunity-panel .job-meta').first()).toContainText(
    'Remote · United States',
  );
  // The role title leads each card; the company sits in the smaller detail line.
  const size = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  expect(await size('.opportunity-panel h2')).toBeGreaterThan(await size('.company-label'));
  await page.getByLabel('US locations only').uncheck();
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1].searchParams.get('region')).toBe('all');
  await expect(
    page.getByText('Some sources could not be reached.', { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Open posting/ })).toHaveAttribute(
    'href',
    'https://example.com/northstar/intern',
  );
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: /Dark mode|Light mode/ }).click();
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 950 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.evaluate(async () => {
        window.scrollTo(0, 0);
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await page.screenshot({
        animations: 'disabled',
        path: `test-results/job-search-${theme}-${width}.png`,
        fullPage: true,
      });
    }
  }
});

test('job search shows API failures and honest empty results without example jobs', async ({
  page,
}) => {
  await page.route('**/api/jobs?**', (route) =>
    route.fulfill({
      status: 503,
      json: { error: 'Job sources are unavailable right now. Try again shortly.' },
    }),
  );
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('design');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('unavailable');
  await expect(page.getByRole('button', { name: /Save role/ })).toHaveCount(0);
  await page.route('**/api/jobs?**', (route) =>
    route.fulfill({ json: { ...jobSearchResponse, jobs: [], total: 0 } }),
  );
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No matching jobs' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('application load failure blocks saving and retry restores the existing tracker', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('mock-records-error', 'permission-denied');
    localStorage.setItem(
      'mock-applications',
      JSON.stringify([
        {
          id: 'existing',
          company: 'Example Studio',
          role: 'Design Intern',
          status: 'Saved',
          location: 'Boston, MA',
          deadline: '2099-06-01',
          notes: '',
          link: 'https://example.com/existing',
          createdAt: 1,
        },
      ]),
    );
  });
  await page.goto('/#recommendations');
  const error = page.getByRole('alert').filter({ hasText: 'Could not load your applications' });
  await expect(error).toContainText('Firebase denied access');
  await expect(error).toContainText('permission-denied');
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  const save = page.getByRole('button', { name: /Save role/ });
  await expect(save).toBeDisabled();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('mock-applications')).length),
  ).toBe(1);
  await page.evaluate(() => localStorage.removeItem('mock-records-error'));
  await page.getByRole('button', { name: 'Retry loading workspace' }).click();
  await expect(error).toHaveCount(0);
  await expect(save).toBeEnabled();
  await save.click();
  await expect(
    page.getByRole('status').filter({ hasText: 'saved to your applications' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Example Studio', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Northstar Labs', exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('mock-applications')).length),
  ).toBe(2);
});

test('opening the site warms feeds and cached search results update after background refresh', async ({
  page,
}) => {
  let warms = 0;
  let searches = 0;
  await page.route('**/api/jobs/warm', (route) => {
    warms++;
    return route.fulfill({ status: 202, json: { status: 'accepted' } });
  });
  await page.route('**/api/jobs?**', (route) => {
    searches++;
    return route.fulfill({
      json: {
        ...jobSearchResponse,
        refreshing: searches === 1,
        jobs: jobSearchResponse.jobs.map((job) => ({
          ...job,
          description: searches === 1 ? 'Cached listing text.' : 'Updated listing text.',
        })),
        sources: jobSearchResponse.sources.map((source) => ({ ...source, stale: searches === 1 })),
      },
    });
  });
  await page.goto('/');
  await expect.poll(() => warms).toBeGreaterThan(0);
  expect(searches).toBe(0);
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await page.getByText('Job details', { exact: true }).click();
  await expect(page.getByText('Cached listing text.', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Updating job feeds in the background.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Updated listing text.', { exact: true })).toBeVisible({
    timeout: 7000,
  });
  await expect(
    page.getByText('Updating job feeds in the background.', { exact: true }),
  ).toHaveCount(0);
  expect(searches).toBe(2);
});

test('a partial warmup does not claim there are no matching jobs', async ({ page }) => {
  let searches = 0;
  let release;
  const updated = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/api/jobs?**', async (route) => {
    searches++;
    if (searches > 1) await updated;
    return route.fulfill({
      json:
        searches === 1
          ? {
              ...jobSearchResponse,
              jobs: [],
              total: 0,
              refreshing: true,
              sources: jobSearchResponse.sources.map((source) => ({
                ...source,
                status: 'loading',
                count: 0,
              })),
            }
          : { ...jobSearchResponse, refreshing: false },
    });
  });
  try {
    await page.goto('/#recommendations');
    await page.getByLabel('Search opportunities').fill('software');
    await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
    await expect(
      page.getByText('Updating job feeds in the background.', { exact: true }),
    ).toBeVisible();
    expect(await page.getByRole('heading', { name: 'No matching jobs' }).count()).toBe(0);
    release();
    await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible({
      timeout: 7000,
    });
  } finally {
    release();
  }
});

test('aggregated jobs keep the provider apply link and visible source attribution', async ({
  page,
}) => {
  const apply = 'https://himalayas.app/companies/example/jobs/intern?utm_source=api';
  const source = 'https://himalayas.app/companies/example/jobs/intern';
  await page.route('**/api/jobs?**', (route) =>
    route.fulfill({
      json: {
        ...jobSearchResponse,
        jobs: jobSearchResponse.jobs.map((job) => ({
          ...job,
          source: 'Himalayas US internships',
          url: apply,
          sourceUrl: source,
        })),
      },
    }),
  );
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('design');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('link', { name: /Open posting/ })).toHaveAttribute('href', apply);
  await expect(page.locator('.job-source a')).toHaveAttribute('href', source);
});

test('job counts describe visible cards and load-more keeps keyboard focus in the new results', async ({
  page,
}) => {
  const jobs = Array.from({ length: 100 }, (_, i) => ({
    ...jobSearchResponse.jobs[0],
    id: `demo:${i}`,
    title: `Software Intern ${i + 1}`,
    url: `https://example.com/jobs/${i}`,
  }));
  await page.route('**/api/jobs?**', (route) =>
    route.fulfill({ json: { ...jobSearchResponse, total: 145, jobs } }),
  );
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.locator('.opportunity-panel')).toHaveCount(20);
  await expect(page.locator('.job-search-summary')).toContainText('Showing 20 of 145 matches');
  await expect(
    page.getByText('Top 100 matches loaded. Narrow your search to see other matches.', {
      exact: true,
    }),
  ).toBeVisible();
  const footer = page.locator('.job-results-footer');
  await expect(footer).toContainText('20 of 100 loaded jobs shown');
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: /Dark mode|Light mode/ }).click();
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 950 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await footer.screenshot({
        animations: 'disabled',
        path: `test-results/job-footer-${theme}-${width}.png`,
      });
    }
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  const more = page.getByRole('button', { name: 'Load 20 more jobs', exact: true });
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.opportunity-panel')).toHaveCount(40);
  await expect(
    page.getByRole('heading', { name: 'Software Intern 21', exact: true }),
  ).toBeFocused();
  await expect(page.locator('.job-search-summary')).toContainText('Showing 40 of 145 matches');
  for (let i = 0; i < 3; i++) await more.click();
  await expect(page.locator('.opportunity-panel')).toHaveCount(100);
  await expect(more).toHaveCount(0);
  await expect(footer).toContainText('100 of 100 loaded jobs shown');
  await page.route('**/api/jobs?**', (route) =>
    route.fulfill({ json: { ...jobSearchResponse, total: 15, jobs: jobs.slice(0, 15) } }),
  );
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.locator('.opportunity-panel')).toHaveCount(15);
  await expect(page.locator('.job-search-summary')).toContainText('Showing 15 of 15 matches');
  await expect(page.getByText(/Top 100 matches loaded/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Load .* more jobs/ })).toHaveCount(0);
});

for (const [filename, ids] of [
  ['resume-react.pdf', ['javascript', 'react', 'sql']],
  ['resume-analysis.docx', ['python', 'excel', 'tableau']],
]) {
  test(`uploaded ${filename} supplies only recognized skills to resume ranking`, async ({
    page,
  }) => {
    const { readFile } = await import('node:fs/promises');
    const bytes = await readFile(new URL(`../fixtures/${filename}`, import.meta.url));
    await page.route('**/mock-resume.pdf', (route) =>
      route.fulfill({
        contentType: filename.endsWith('pdf')
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        body: bytes,
      }),
    );
    const requests = [];
    await page.route('**/api/jobs?**', (route) => {
      requests.push(new URL(route.request().url()));
      return route.fulfill({
        json: {
          ...jobSearchResponse,
          jobs: jobSearchResponse.jobs.map((job) => ({
            ...job,
            resumeMatch: {
              score: 2 / 3,
              matched: ['React', 'JavaScript'],
              listed: ['React', 'JavaScript', 'TypeScript'],
              missing: ['TypeScript'],
            },
          })),
        },
      });
    });
    await page.goto('/#resumes');
    await page.getByLabel('Resume files').setInputFiles({
      name: filename,
      mimeType: filename.endsWith('pdf')
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: bytes,
    });
    await expect(page.getByRole('heading', { name: filename, exact: true })).toBeVisible();
    await page.getByRole('button', { name: `Edit ${filename}`, exact: true }).click();
    await page
      .getByRole('dialog')
      .getByLabel('Tags (comma separated)')
      .fill(filename.endsWith('pdf') ? 'Python' : 'React');
    await page.getByRole('button', { name: 'Save changes', exact: true }).click();
    await page.getByRole('link', { name: 'Discover', exact: true }).click();
    await expect(page.getByText('3 resume skills recognized', { exact: true })).toBeVisible({
      timeout: 15000,
    });
    await page.getByLabel('Search opportunities').fill('software');
    await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
    expect(requests[0].searchParams.get('skills').split(',').sort()).toEqual([...ids].sort());
    expect(requests[0].href).not.toContain('synthetic-contact');
    expect(requests[0].searchParams.has('resume')).toBe(false);
    await expect(page.getByText('2 of 3 listed skills matched', { exact: true })).toBeVisible();
    await page.getByText('2 of 3 listed skills matched', { exact: true }).click();
    await expect(
      page.getByText('Not found in resume text: TypeScript', { exact: true }),
    ).toBeVisible();
    if (filename.endsWith('pdf')) {
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark')
          await page.getByRole('button', { name: /Dark mode|Light mode/ }).click();
        await page.setViewportSize({ width: 390, height: 950 });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
          animations: 'disabled',
          path: `test-results/resume-match-${theme}-390.png`,
          fullPage: true,
        });
      }
    }
    await page.getByLabel('Rank using resume').selectOption('');
    await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
    expect(requests[1].searchParams.has('skills')).toBe(false);
  });
}

test('legacy DOC stays usable in the library but does not pretend to have a resume match', async ({
  page,
}) => {
  const requests = [];
  await page.route('**/api/jobs?**', (route) => {
    requests.push(new URL(route.request().url()));
    return route.fulfill({ json: jobSearchResponse });
  });
  await page.goto('/#resumes');
  await page.getByLabel('Resume files').setInputFiles({
    name: 'legacy-resume.doc',
    mimeType: 'application/msword',
    buffer: Buffer.from('Synthetic legacy format fixture'),
  });
  await expect(page.getByRole('heading', { name: 'legacy-resume.doc', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Automatic matching supports PDF and DOCX');
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  expect(requests[0].searchParams.has('skills')).toBe(false);
  await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
});

test('job search exposes a labeled loading spinner and honors reduced motion', async ({ page }) => {
  let release;
  const waiting = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/api/jobs?**', async (route) => {
    await waiting;
    return route.fulfill({ json: jobSearchResponse });
  });
  try {
    await page.goto('/#recommendations');
    await page.getByLabel('Search opportunities').fill('software');
    await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
    const button = page.getByRole('button', { name: 'Searching…', exact: true });
    await expect(button).toBeDisabled();
    await expect(button.locator('.syllabus-spinner')).toBeVisible();
    const status = page
      .getByRole('status')
      .filter({ hasText: 'Searching employer boards and job feeds…' });
    await expect(status.locator('.syllabus-spinner')).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(
      await status
        .locator('.syllabus-spinner')
        .evaluate((node) => getComputedStyle(node).animationName),
    ).toBe('none');
    release();
    await expect(page.getByRole('button', { name: 'Search jobs', exact: true })).toBeEnabled();
    await expect(status).toHaveCount(0);
  } finally {
    release();
  }
});

test('community listings disclose missing descriptions and preserve source and save links', async ({
  page,
}) => {
  const apply = 'https://example.com/community-intern';
  const source = 'https://github.com/vanshb03/Summer2027-Internships';
  await page.route('**/api/jobs?**', (route) =>
    route.fulfill({
      json: {
        ...jobSearchResponse,
        jobs: jobSearchResponse.jobs.map((job) => ({
          ...job,
          detailsLimited: true,
          description: '',
          educationLevel: 'unspecified',
          source: 'Vansh / CSCareers 2027',
          sourceUrl: source,
          url: apply,
        })),
      },
    }),
  );
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(
    page.getByText('Open the posting to review requirements.', { exact: true }),
  ).toBeVisible();
  await page.getByText('Job details', { exact: true }).click();
  await expect(page.getByText('Undergraduate eligible', { exact: true })).toHaveCount(0);
  await expect(page.locator('.job-source a')).toHaveAttribute('href', source);
  await expect(page.getByRole('link', { name: /Open posting/ })).toHaveAttribute('href', apply);
  await page.getByRole('button', { name: /Save role.*Northstar Labs/ }).click();
  await expect(page.getByRole('button', { name: /Saved to applications/ })).toBeDisabled();
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Northstar Labs', exact: true })).toBeVisible();
});

test('original posting requirements replace sparse community results in the background', async ({
  page,
}) => {
  let calls = 0;
  await page.route('**/api/jobs?**', (route) => {
    calls++;
    return route.fulfill({
      json: {
        ...jobSearchResponse,
        enriching: calls === 1,
        jobs: jobSearchResponse.jobs.map((job) => ({
          ...job,
          detailsLimited: calls === 1,
          detailsState: calls === 1 ? 'pending' : 'ready',
          description:
            calls === 1
              ? ''
              : 'Original requirements: investigate security incidents with Splunk and Python.',
        })),
      },
    });
  });
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('cybersecurity');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Reading original posting requirements…' }),
  ).toBeVisible();
  await expect(page.getByText('Reading posting requirements…', { exact: true })).toBeVisible();
  // Full requirements appear inside Job details once read.
  await page.getByText('Job details', { exact: true }).click();
  await expect(
    page.getByText(
      'Original requirements: investigate security incidents with Splunk and Python.',
      { exact: true },
    ),
  ).toBeVisible({ timeout: 12000 });
  await expect(
    page.getByRole('status').filter({ hasText: 'Reading original posting requirements…' }),
  ).toHaveCount(0);
  expect(calls).toBe(2);
});

test('a saved role remains saved when another source supplies its duplicate', async ({ page }) => {
  let searches = 0;
  await page.route('**/api/jobs?**', (route) => {
    searches++;
    return route.fulfill({
      json: {
        ...jobSearchResponse,
        jobs: jobSearchResponse.jobs.map((job) =>
          searches === 1
            ? job
            : {
                ...job,
                id: 'another-source:intern',
                url: 'https://example.com/another-source/intern',
                duplicateIds: [job.id, 'another-source:intern'],
                duplicateUrls: [job.url],
              },
        ),
      },
    });
  });
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await page.getByRole('button', { name: /Save role.*Northstar Labs/ }).click();
  await expect(page.getByRole('button', { name: /Saved to applications/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('button', { name: /Saved to applications/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /Save role.*Northstar Labs/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Northstar Labs', exact: true })).toHaveCount(1);
});

test('job search keeps extra options collapsed and supports keyboard filtering', async ({
  page,
}) => {
  const requests = [];
  await page.route('**/api/jobs?**', (route) => {
    requests.push(new URL(route.request().url()));
    return route.fulfill({ json: jobSearchResponse });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#recommendations');
  await expect(page.getByLabel('Search opportunities')).toBeVisible();
  await expect(page.getByLabel('Location', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Experience')).not.toBeVisible();
  const options = page.locator('.job-search-options > summary');
  await options.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Experience')).toBeVisible();
  await page.getByLabel('Experience').selectOption('internship');
  await page.getByLabel('Remote only').check();
  await options.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Experience')).not.toBeVisible();
  await expect(page.locator('.job-search-option-summary')).toContainText('Internships only');
  await expect(page.locator('.job-search-option-summary')).toContainText('Remote');
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
  expect(requests[0].searchParams.get('level')).toBe('internship');
  expect(requests[0].searchParams.get('remote')).toBe('true');
  await expect(page.locator('.job-source-details')).not.toHaveAttribute('open');
  await expect(page.locator('.job-match-reason')).not.toBeVisible();
  const details = page.getByText('Job details', { exact: true });
  await details.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.job-match-reason')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.job-match-reason')).not.toBeVisible();
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: /Dark mode|Light mode/ }).click();
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(async () => {
        window.scrollTo(0, 0);
        await document.fonts.ready;
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({
        path: `.planning/2026-11-05-simplify-job-search/search-${theme}-${width}.png`,
        fullPage: true,
        animations: 'disabled',
      });
    }
  }
  expect(
    await page.locator('.job-source-details').evaluate((el) => el.getBoundingClientRect().top),
  ).toBeGreaterThan(
    await page.locator('#job-results').evaluate((el) => el.getBoundingClientRect().bottom),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('expanded resume skills stay below the picker without shifting search controls', async ({
  page,
}) => {
  // Isolate this layout regression from parsing; parser integration has separate real-file tests.
  await page.route('**/src/services/resumeText.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: 'export async function readUploadedResume() { return "JavaScript Python C# Rust Bash SQL Git Docker Linux AWS Cybersecurity Networking Wireshark Splunk"; }',
    }),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#resumes');
  const { readFile } = await import('node:fs/promises');
  const filename = 'Example_Student_Cybersecurity_Internship_Resume_2027.pdf';
  await page.getByLabel('Resume files').setInputFiles({
    name: filename,
    mimeType: 'application/pdf',
    buffer: await readFile(new URL('../fixtures/resume-react.pdf', import.meta.url)),
  });
  await expect(page.getByRole('heading', { name: filename, exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  const skills = page.getByText('14 resume skills recognized', { exact: true });
  await expect(skills).toBeVisible();
  const picker = page.getByLabel('Rank using resume');
  const initialTop = (await picker.boundingBox()).y;
  await skills.click();
  expect(Math.abs((await picker.boundingBox()).y - initialTop)).toBeLessThan(1);
  const detail = page.locator('.job-resume-details');
  await expect(detail).toContainText('Wireshark');
  const detailBox = await detail.boundingBox();
  const pickerBox = await picker.boundingBox();
  expect(detailBox.y).toBeGreaterThanOrEqual(pickerBox.y + pickerBox.height);
  await page.getByLabel('Search opportunities').fill('cybersecurity');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: /Dark mode|Light mode/ }).click();
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(async () => {
        window.scrollTo(0, 0);
        await document.fonts.ready;
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({
        path: `.planning/2026-11-05-simplify-job-search/expanded-${theme}-${width}.png`,
        fullPage: true,
        animations: 'disabled',
      });
    }
  }
  await skills.click();
  await expect(detail).not.toBeVisible();
});
