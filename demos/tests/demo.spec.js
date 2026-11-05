import { test, expect } from '@playwright/test';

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
