import { test, expect, waitForRoom } from './support/fixtures.js';
import {
  HEADINGS,
  LOOKBOOK_PATH,
  SAMPLE_COLLECTION_PATH,
  createStepHeading,
  expectNoHorizontalOverflow,
  pageHeading,
} from './support/site.js';
import { expectStudioReady, skipTourWhenShown } from './support/studio.js';

const heading = (name) => (page) => waitForRoom(page, pageHeading(page, name));
const createStep = (step) => (page) => waitForRoom(page, createStepHeading(page, step));
const studio = (name) => (page) => expectStudioReady(page, name);

/** Every route, with what proves it has arrived. */
const ROUTES = [
  { name: 'home', path: '/', arrived: heading(HEADINGS.home) },
  { name: 'create, the question', path: '/create', arrived: createStep('question') },
  { name: 'create, the frame chooser', path: '/create?step=choose', arrived: createStep('chooser') },
  { name: 'create, dressed in Look 04', path: '/create?look=04', arrived: createStep('chooser') },
  {
    name: 'frame studio',
    path: '/studio/new?garment=frame-bookmark',
    arrived: studio('Untitled bookmark'),
  },
  { name: 'projects', path: '/projects', arrived: heading(HEADINGS.projects) },
  { name: 'collections', path: '/collections', arrived: heading(HEADINGS.collections) },
  {
    name: 'sample collection, grid',
    path: SAMPLE_COLLECTION_PATH,
    arrived: heading(HEADINGS.sampleCollection),
  },
  {
    name: 'lookbook (sample collection, editorial)',
    path: LOOKBOOK_PATH,
    arrived: heading(HEADINGS.sampleCollection),
  },
  { name: 'not found', path: '/no-such-room', arrived: heading(HEADINGS.notFound) },
  {
    name: 'internal garment studio',
    path: '/studio/new?garment=kurta',
    arrived: studio('Untitled kurta'),
  },
];

test.describe('layout integrity @mobile', () => {
  for (const route of ROUTES) {
    test(`${route.name}: no sideways scrolling and no console errors`, async ({
      page,
      consoleErrors,
    }) => {
      await skipTourWhenShown(page);
      await page.goto(route.path);
      await route.arrived(page);
      await expectNoHorizontalOverflow(page);
      expect(consoleErrors).toEqual([]);
    });
  }
});
