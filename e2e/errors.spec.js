import { test, expect, waitForRoom } from './support/fixtures.js';
import { HEADINGS, openPage, pageHeading } from './support/site.js';

test('an unknown address shows the not-found page with a way home', async ({
  page,
  consoleErrors,
}) => {
  await openPage(page, '/no-such-room', HEADINGS.notFound);
  await expect(page).toHaveTitle(/^Page not found — /);
  await expect(page.getByRole('link', { name: 'Your projects' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the Atelier' }).click();
  await expect(pageHeading(page, HEADINGS.home)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  expect(consoleErrors).toEqual([]);
});

test('a studio link with an unknown garment explains itself and creates nothing', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/studio/new?garment=nope');
  await waitForRoom(page, pageHeading(page, 'That garment is not in the Atelier yet'));
  await expect(
    page.getByText('We do not have a garment called “nope”.', { exact: false }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(
    pageHeading(page, HEADINGS.home),
    '"Back to home" should land on the home page, not in a newly created design',
  ).toBeVisible();
  await expect(page).toHaveURL(/\/$/);

  await openPage(page, '/projects', HEADINGS.projects);
  await expect(page.getByRole('heading', { name: 'No keepsakes yet' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
