import { test, expect } from '@playwright/test';

// The bundled DM Sans face must load from the compiled assets.
const loadedFonts = (page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'loaded').map((f) => f.family);
  });

test('compiled React app loads assets, persists an application, and navigates every page', async ({
  page,
}) => {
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
  await page.reload();
  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Production Test Company', exact: true }),
  ).toBeVisible();
  for (const [name, heading] of [
    ['Answer library', 'Answer library'],
    ['Resumes', 'Resumes'],
    ['Discover', 'Discover your next step'],
    ['Overview', 'Make your next move.'],
  ]) {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  expect(errors).toEqual([]);
});
