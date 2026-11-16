import { test, expect } from '@playwright/test';
import { mockFirebase } from '../fixtures/mockFirebase.js';
import { jobSearchResponse } from '../fixtures/jobSearch.js';

// The bundled DM Sans face must load from the compiled assets.
const loadedFonts = (page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'loaded').map((f) => f.family);
  });

test('compiled React app loads assets, persists an application, and navigates every page', async ({
  page,
}) => {
  await mockFirebase(page, '**/assets/firebase-*.js');
  await page.route('**/api/jobs?**', (route) => route.fulfill({ json: jobSearchResponse }));
  const invalid = await page.request.get('/api/jobs?query=x');
  expect(invalid.status()).toBe(400);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Make your next move.' })).toBeVisible();
  expect(
    await page
      .locator('.sidebar img')
      .evaluate((image) => image.complete && image.naturalWidth > 0),
  ).toBe(true);
  expect(await page.locator('body').evaluate((body) => getComputedStyle(body).margin)).toBe('0px');
  expect(await loadedFonts(page)).toContain('DM Sans');
  await page.getByRole('button', { name: 'Add application', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Company', { exact: true }).fill('Production Test Company');
  await dialog.getByLabel('Role', { exact: true }).fill('Synthetic Intern');
  await dialog.getByRole('button', { name: 'Save application' }).click();
  // Reload only after the asynchronous save completes and closes the dialog.
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Production Test Company', exact: true }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Production Test Company', exact: true }),
  ).toBeVisible();
  for (const [name, heading] of [
    ['Answer library', 'Answer library'],
    ['Resumes', 'Resumes'],
    ['Discover', 'Search jobs'],
    ['Overview', 'Make your next move.'],
  ]) {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  await page.getByLabel('Search opportunities').fill('react');
  await page.getByRole('button', { name: 'Search jobs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Software Engineering Intern' })).toBeVisible();
  await page.getByRole('button', { name: /Save role.*Northstar Labs/ }).click();
  await expect(page.getByRole('button', { name: /Saved to applications/ })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('compiled PDF and DOCX workers extract uploaded resume skills', async ({ page }) => {
  const { readFile } = await import('node:fs/promises');
  await mockFirebase(page, '**/assets/firebase-*.js');
  const requests = [];
  await page.route('**/api/jobs?**', (route) => {
    requests.push(new URL(route.request().url()));
    return route.fulfill({ json: jobSearchResponse });
  });
  for (const [filename, expected] of [
    ['resume-react.pdf', ['javascript', 'react', 'sql']],
    ['resume-analysis.docx', ['python', 'excel', 'tableau']],
  ]) {
    const bytes = await readFile(new URL(`../fixtures/${filename}`, import.meta.url));
    await page.route('**/mock-resume.pdf', (route) =>
      route.fulfill({ contentType: 'application/octet-stream', body: bytes }),
    );
    await page.goto('/#resumes');
    await page.getByLabel('Resume files').setInputFiles({
      name: filename,
      mimeType: filename.endsWith('pdf')
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: bytes,
    });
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
    expect(requests.at(-1).searchParams.get('skills').split(',').sort()).toEqual(
      [...expected].sort(),
    );
  }
});
