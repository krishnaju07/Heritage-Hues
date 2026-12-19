import { test, expect, waitForRoom } from './support/fixtures.js';
import {
  HEADINGS,
  SAMPLE_COLLECTION_PATH,
  expectNoHorizontalOverflow,
  pageHeading,
} from './support/site.js';
import { expectStudioReady, skipTourWhenShown } from './support/studio.js';

/** Every route, with what proves it has arrived. */
const ROUTES = [
  { name: 'home', path: '/', heading: HEADINGS.home },
  { name: 'projects', path: '/projects', heading: HEADINGS.projects },
  { name: 'collections', path: '/collections', heading: HEADINGS.collections },
  {
    name: 'sample collection, grid',
    path: SAMPLE_COLLECTION_PATH,
    heading: HEADINGS.sampleCollection,
  },
  {
    name: 'sample collection, editorial',
    path: `${SAMPLE_COLLECTION_PATH}?view=editorial`,
    heading: HEADINGS.sampleCollection,
  },
  { name: 'not found', path: '/no-such-room', heading: HEADINGS.notFound },
  { name: 'studio', path: '/studio/new?garment=kurta', studio: true },
];

test.describe('layout integrity @mobile', () => {
  for (const route of ROUTES) {
    test(`${route.name}: no sideways scrolling and no console errors`, async ({
      page,
      consoleErrors,
    }) => {
      await skipTourWhenShown(page);
      await page.goto(route.path);
      if (route.studio) await expectStudioReady(page, 'Untitled kurta');
      else await waitForRoom(page, pageHeading(page, route.heading));
      await expectNoHorizontalOverflow(page);
      expect(consoleErrors).toEqual([]);
    });
  }
});
