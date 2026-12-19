import { test, expect } from './support/fixtures.js';
import { expectNoBlockingA11yViolations } from './support/axe.js';
import { revealWholePage, waitForMotionToSettle } from './support/motion.js';
import { HEADINGS, SAMPLE_COLLECTION_PATH, openPage } from './support/site.js';
import { openExportStudio, openNewDesign, skipTour } from './support/studio.js';
import { STORAGE_KEYS } from '../src/constants/index.js';

const SITE_ROUTES = [
  { name: 'home', path: '/', heading: HEADINGS.home },
  { name: 'projects', path: '/projects', heading: HEADINGS.projects },
  { name: 'collections', path: '/collections', heading: HEADINGS.collections },
  { name: 'sample collection', path: SAMPLE_COLLECTION_PATH, heading: HEADINGS.sampleCollection },
];

for (const theme of ['light', 'dark']) {
  test.describe(`accessibility, ${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      // The theme the visitor chose last time, as the settings store keeps it.
      await page.addInitScript(
        ([key, value]) => window.localStorage.setItem(key, value),
        [STORAGE_KEYS.theme, theme],
      );
    });

    for (const route of SITE_ROUTES) {
      test(`${route.name} has no serious or critical axe violations`, async ({ page }) => {
        await openPage(page, route.path, route.heading);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await revealWholePage(page);
        await expectNoBlockingA11yViolations(page);
      });
    }

    test('the studio and its Export dialog have no serious or critical axe violations', async ({
      page,
    }) => {
      await openNewDesign(page, 'garment=kurta', 'Untitled kurta');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await skipTour(page);
      await waitForMotionToSettle(page);
      await expectNoBlockingA11yViolations(page);

      const dialog = await openExportStudio(page);
      await expect(dialog.getByRole('figure').getByRole('img')).toBeVisible();
      await waitForMotionToSettle(page);
      await expectNoBlockingA11yViolations(page);
    });
  });
}
