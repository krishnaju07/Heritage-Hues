import { test, expect, waitForRoom } from './support/fixtures.js';
import { downloadPng } from './support/png.js';
import { HEADINGS, createStepHeading, frameChoice, openPage, pageHeading } from './support/site.js';
import {
  KEEPSAKE_SIGNATURE,
  expectStudioReady,
  openKeepIt,
  skipTourWhenShown,
} from './support/studio.js';

test('lookbook: "Make it yours" on Look 04 leads to the frame chooser and a 1290 × 2796 phone wallpaper', async ({
  page,
  consoleErrors,
}) => {
  await skipTourWhenShown(page);
  await openPage(page, '/collections', HEADINGS.collections);

  await test.step('open the sample collection in the editorial view', async () => {
    await page.getByRole('link', { name: 'Open collection' }).click();
    await expect(pageHeading(page, HEADINGS.sampleCollection)).toBeVisible();
    await expect(page).toHaveURL(/\/collections\/where-ajrakh-meets-kalamkari$/);
    const layout = page.getByRole('radiogroup', { name: 'Layout' });
    await layout.getByRole('radio', { name: 'Editorial' }).click();
    await expect(layout.getByRole('radio', { name: 'Editorial' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page).toHaveURL(/[?&]view=editorial/);
  });

  const look = page.getByRole('article', { name: 'Look 04 — Crimson Lattice Maxi', exact: true });

  await test.step('Look 04 invites "Make it yours", never garment remixing', async () => {
    const heading = look.getByRole('heading', { name: 'Look 04 — Crimson Lattice Maxi', exact: true });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveCSS('text-transform', 'uppercase');
    await expect(page.getByRole('link', { name: /Remix/ })).toHaveCount(0);
    await look.getByRole('link', { name: /^Make it yours/ }).click();
  });

  await test.step('/create?look=04 opens the chooser dressed in the look', async () => {
    await expect(createStepHeading(page, 'chooser')).toBeVisible();
    await expect(page).toHaveURL(/\/create\?look=04$/);
    await expect(page.getByText(/^With the print and colours of /)).toBeVisible();
    await expect(frameChoice(page, 'Phone wallpaper')).toHaveAttribute(
      'href',
      /^\/studio\/new\?garment=frame-wallpaper&look=04/,
    );
  });

  await test.step('the phone wallpaper opens in the frame studio', async () => {
    await frameChoice(page, 'Phone wallpaper').click();
    await expectStudioReady(page);
    await expect(page.getByText('Atelier · Phone wallpaper')).toBeVisible();
  });

  await test.step('Keep it downloads the wallpaper at 1290 × 2796', async () => {
    const dialog = await openKeepIt(page);
    await expect(dialog).toContainText('Phone wallpaper · 1290 × 2796 px');
    await expect(dialog.getByText(KEEPSAKE_SIGNATURE, { exact: true })).toBeVisible();
    const file = await downloadPng(page, () =>
      dialog.getByRole('button', { name: 'Download PNG', exact: true }).click(),
    );
    expect({ width: file.width, height: file.height }).toEqual({ width: 1290, height: 2796 });
  });

  expect(consoleErrors).toEqual([]);
});

test('an old garment remix link lands on the frame chooser dressed in that look', async ({
  page,
  consoleErrors,
}) => {
  await page.goto('/studio/new?remix=01');
  await waitForRoom(page, createStepHeading(page, 'chooser'));
  await expect(page).toHaveURL(/\/create\?look=01$/);
  await expect(page.getByText(/^With the print and colours of /)).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
