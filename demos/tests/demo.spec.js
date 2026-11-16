import { test, expect } from '@playwright/test';
import { jobSearchResponse } from '../../tests/fixtures/jobSearch.js';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/jobs/warm', (route) =>
    route.fulfill({ status: 202, json: { status: 'accepted' } }),
  );
});

test('demo renders the app with sample data and never touches storage or Firebase', async ({
  page,
}) => {
  const errors = [];
  const firebaseRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (/firebase|googleapis/.test(request.url())) firebaseRequests.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Make your next move, Rowan.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cedar Robotics' })).toBeVisible();

  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await page.getByLabel('Stage for Juniper Studio').selectOption('Offer');
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.locator('.metric').filter({ hasText: 'Offers' })).toContainText('2');

  await page.getByRole('link', { name: 'Resumes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Rowan_Morgan_Frontend.pdf' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();

  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  expect(firebaseRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test('demo search saves to the tracker and dashboard without Firebase', async ({ page }) => {
  const firebaseRequests = [];
  page.on('request', (request) => {
    if (/firebase|googleapis/.test(request.url())) firebaseRequests.push(request.url());
  });
  await page.route('**/api/jobs?**', (route) => route.fulfill({ json: jobSearchResponse }));
  await page.goto('/');
  const applications = page.locator('.metric').filter({ hasText: 'Applications' }).locator('dd');
  const initialCount = Number(await applications.textContent());
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await page.getByRole('button', { name: /Save role/ }).click();
  await expect(page.getByRole('button', { name: /Saved to applications/ })).toBeDisabled();
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await page.getByLabel('Filter by stage').selectOption('Saved');
  await expect(page.getByRole('button', { name: 'Northstar Labs', exact: true })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Open job link for Northstar Labs' }),
  ).toHaveAttribute('href', 'https://example.com/northstar/intern');
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(applications).toHaveText(String(initialCount + 1));
  expect(firebaseRequests).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('localhost demo reads uploaded PDF and DOCX resumes without Firebase', async ({ page }) => {
  const { fileURLToPath } = await import('node:url');
  const failures = [];
  let loads = 0;
  page.on('load', () => loads++);
  page.on('pageerror', (error) => failures.push(error.message));
  await page.route('**/api/jobs?**', (route) => route.fulfill({ json: jobSearchResponse }));
  await page.goto('http://localhost:5175/#resumes');
  for (const filename of ['resume-react.pdf', 'resume-analysis.docx']) {
    await page.getByRole('link', { name: 'Resumes', exact: true }).click();
    await page
      .getByLabel('Resume files')
      .setInputFiles(fileURLToPath(new URL(`../../tests/fixtures/${filename}`, import.meta.url)));
    await expect(page.getByRole('heading', { name: filename, exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Discover', exact: true }).click();
    const option = page
      .getByLabel('Rank using resume')
      .locator('option')
      .filter({ hasText: filename });
    await page.getByLabel('Rank using resume').selectOption(await option.getAttribute('value'));
    await expect(page.getByText('3 resume skills recognized', { exact: true })).toBeVisible({
      timeout: 15000,
    });
    await page.getByLabel('Search opportunities').fill('software');
    await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
  }
  expect(failures).toEqual([]);
  expect(loads).toBe(1);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('failed PDF reader import shows recovery instructions and leaves search usable', async ({
  page,
}) => {
  const { fileURLToPath } = await import('node:url');
  await page.route('**/pdfjs-dist_build_pdf__mjs.js*', (route) => route.abort('failed'));
  await page.route('**/api/jobs?**', (route) => route.fulfill({ json: jobSearchResponse }));
  await page.goto('/#resumes');
  await page
    .getByLabel('Resume files')
    .setInputFiles(
      fileURLToPath(new URL('../../tests/fixtures/resume-react.pdf', import.meta.url)),
    );
  await expect(page.getByRole('heading', { name: 'resume-react.pdf', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Could not load the PDF reader. Refresh the page and try again.',
  );
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
});

test('job search network failures give a recoverable error and can be retried', async ({
  page,
}) => {
  let calls = 0;
  await page.route('**/api/jobs?**', (route) =>
    ++calls === 1 ? route.abort('failed') : route.fulfill({ json: jobSearchResponse }),
  );
  await page.goto('/#recommendations');
  await page.getByLabel('Search opportunities').fill('software');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Could not reach job search. Check your connection and try again.',
  );
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
});
