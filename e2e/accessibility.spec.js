import { test, expect, waitForRoom } from './support/fixtures.js';
import { expectNoBlockingA11yViolations } from './support/axe.js';
import { revealWholePage, waitForMotionToSettle } from './support/motion.js';
import {
  HEADINGS,
  LOOKBOOK_PATH,
  SAMPLE_COLLECTION_PATH,
  createStepHeading,
  pageHeading,
} from './support/site.js';
import {
  openExportStudio,
  openKeepIt,
  openNewDesign,
  skipFrameTour,
  skipTour,
} from './support/studio.js';
import { STORAGE_KEYS } from '../src/constants/index.js';

/** Each route, with what proves it has arrived. */
const SITE_ROUTES = [
  { name: 'home', path: '/', arrived: (page) => pageHeading(page, HEADINGS.home) },
  { name: 'create, the question', path: '/create', arrived: (page) => createStepHeading(page, 'question') },
  {
    name: 'create, the frame chooser',
    path: '/create?step=choose',
    arrived: (page) => createStepHeading(page, 'chooser'),
  },
  { name: 'projects', path: '/projects', arrived: (page) => pageHeading(page, HEADINGS.projects) },
  {
    name: 'collections',
    path: '/collections',
    arrived: (page) => pageHeading(page, HEADINGS.collections),
  },
  {
    name: 'sample collection',
    path: SAMPLE_COLLECTION_PATH,
    arrived: (page) => pageHeading(page, HEADINGS.sampleCollection),
  },
  {
    name: 'lookbook (editorial)',
    path: LOOKBOOK_PATH,
    arrived: (page) => pageHeading(page, HEADINGS.sampleCollection),
  },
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
        await page.goto(route.path);
        await waitForRoom(page, route.arrived(page));
        await expect(route.arrived(page)).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await revealWholePage(page);
        await expectNoBlockingA11yViolations(page);
      });
    }

    test('the frame studio and its Keep it dialog have no serious or critical axe violations', async ({
      page,
    }) => {
      await openNewDesign(page, 'garment=frame-bookmark', 'Untitled bookmark');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await skipFrameTour(page);
      await waitForMotionToSettle(page);
      await expectNoBlockingA11yViolations(page);

      await openKeepIt(page);
      await waitForMotionToSettle(page);
      await expectNoBlockingA11yViolations(page);
    });

    test('the internal garment studio and its Export dialog have no serious or critical axe violations', async ({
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

test('light is the default theme for a first visit', async ({ page }) => {
  await page.goto('/');
  await waitForRoom(page, pageHeading(page, HEADINGS.home));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
