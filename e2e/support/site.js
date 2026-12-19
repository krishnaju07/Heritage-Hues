import { expect, waitForRoom } from './fixtures.js';

/** Page headings of the site routes, as rendered (level 1). */
export const HEADINGS = Object.freeze({
  home: 'Where Ajrakh Meets Kalamkari',
  projects: 'Your keepsakes',
  collections: 'Collections',
  sampleCollection: 'Where Ajrakh Meets Kalamkari',
  notFound: 'This thread leads nowhere',
});

export const SAMPLE_COLLECTION_PATH = '/collections/where-ajrakh-meets-kalamkari';

/** The lookbook: the sample collection in its editorial view. */
export const LOOKBOOK_PATH = `${SAMPLE_COLLECTION_PATH}?view=editorial`;

/** The visitor flow at /create (docs/EXPERIENCE.md §0, §1): its two steps' headings (level 2). */
export const CREATE_STEPS = Object.freeze({
  question: 'Want to make something of your own?',
  chooser: 'Choose a frame',
});

/** The heading of a /create step (the route's level-1 heading is the visually hidden brand). */
export function createStepHeading(page, step) {
  return page.getByRole('heading', { level: 2, name: CREATE_STEPS[step], exact: true });
}

/** Go to a /create address and wait for the step it opens at. */
export async function openCreateStep(page, path, step) {
  await page.goto(path);
  await waitForRoom(page, createStepHeading(page, step));
  await expect(createStepHeading(page, step)).toBeVisible();
}

/** A frame in the chooser, by its keepsake name ("Bookmark", "Phone wallpaper"). */
export function frameChoice(page, name) {
  return page
    .getByRole('region', { name: CREATE_STEPS.chooser })
    .getByRole('link', { name: new RegExp(`^${name} ,`) });
}

/** The level-1 heading of the page in view (the leaving page is aria-hidden during a transition). */
export function pageHeading(page, name) {
  return page.getByRole('heading', { level: 1, name, exact: true });
}

/** Go to a route and wait for its page heading. */
export async function openPage(page, path, heading) {
  await page.goto(path);
  await waitForRoom(page, pageHeading(page, heading));
  await expect(pageHeading(page, heading)).toBeVisible();
}

/**
 * Assert the document does not scroll sideways. On failure the message lists the widest
 * elements that stick out of the viewport (outside any scroll container), to find the cause.
 */
export async function expectNoHorizontalOverflow(page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const viewport = document.documentElement.clientWidth;
          const overflow = document.documentElement.scrollWidth - viewport;
          if (overflow <= 0) return 'none';
          const clipped = (el) => {
            for (let node = el.parentElement; node; node = node.parentElement) {
              const { overflowX } = getComputedStyle(node);
              if (overflowX !== 'visible')
                return node !== document.body && node !== document.documentElement;
            }
            return false;
          };
          const offenders = [...document.body.querySelectorAll('*')]
            .filter((el) => el.getBoundingClientRect().right > viewport + 1 && !clipped(el))
            .slice(0, 5)
            .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
          return `${overflow}px wider than the viewport: ${offenders.join(' | ')}`;
        }),
      { message: 'page should not scroll horizontally', timeout: 15_000 },
    )
    .toBe('none');
}
