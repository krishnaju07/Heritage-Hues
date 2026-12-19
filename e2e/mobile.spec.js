import { test, expect } from './support/fixtures.js';
import { HEADINGS, expectNoHorizontalOverflow, openPage, pageHeading } from './support/site.js';
import { inspector, openNewDesign, placedMotifs, skipTour } from './support/studio.js';

const MOTIF = 'Eight-point star';

test.describe('phone layouts @mobile', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone-only layout (runs in the mobile project)');

  test('the site menu navigates between pages', async ({ page, consoleErrors }) => {
    await openPage(page, '/', HEADINGS.home);
    const menuButton = page.getByRole('button', { name: 'Open menu' });

    await menuButton.tap();
    const menu = page.getByRole('region', { name: 'Heritage Hues menu' });
    await expect(menu).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await menu
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Collections' })
      .tap();
    await expect(pageHeading(page, HEADINGS.collections)).toBeVisible();
    await expect(menu).toBeHidden();

    await page.getByRole('button', { name: 'Open menu' }).tap();
    await menu
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Projects' })
      .tap();
    await expect(pageHeading(page, HEADINGS.projects)).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(consoleErrors).toEqual([]);
  });

  test('the phone studio opens the library and inspector sheets and places a motif', async ({
    page,
    consoleErrors,
  }) => {
    await openNewDesign(page, 'garment=kurta', 'Untitled kurta');
    await skipTour(page);
    const panels = page.getByRole('navigation', { name: 'Studio panels' });

    await test.step('the library sheet places a motif and closes', async () => {
      await panels.getByRole('button', { name: 'Library' }).tap();
      const sheet = page.getByRole('dialog', { name: 'Library' });
      await expect(sheet).toBeVisible();
      await sheet.getByRole('button', { name: new RegExp(`^${MOTIF}\\. `) }).tap();
      await expect(sheet).toBeHidden();
    });

    await test.step('the inspector sheet shows the placed motif', async () => {
      await panels.getByRole('button', { name: 'Inspect' }).tap();
      const sheet = page.getByRole('dialog', { name: 'Inspect' });
      await expect(sheet).toBeVisible();
      await expect(
        inspector(page).getByRole('heading', { name: MOTIF, exact: true }),
      ).toBeVisible();
      await sheet.getByRole('button', { name: 'Close' }).tap();
      await expect(sheet).toBeHidden();
    });

    await test.step('the layers sheet lists it', async () => {
      await panels.getByRole('button', { name: 'Layers' }).tap();
      const sheet = page.getByRole('dialog', { name: 'Layers' });
      await expect(sheet).toBeVisible();
      await expect(
        placedMotifs(page).getByRole('button', { name: MOTIF, exact: true }),
      ).toBeVisible();
      await sheet.getByRole('button', { name: 'Close' }).tap();
      await expect(sheet).toBeHidden();
    });

    await expectNoHorizontalOverflow(page);
    expect(consoleErrors).toEqual([]);
  });
});
