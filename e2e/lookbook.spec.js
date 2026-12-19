import { test, expect } from './support/fixtures.js';
import { HEADINGS, openPage, pageHeading } from './support/site.js';
import {
  baseColourField,
  expectStudioReady,
  openInspectorTab,
  selectPiece,
  skipTourWhenShown,
} from './support/studio.js';

test('lookbook: the sample collection in the editorial view remixes Look 01 into the studio', async ({
  page,
  consoleErrors,
}) => {
  await skipTourWhenShown(page);
  await openPage(page, '/collections', HEADINGS.collections);

  await test.step('open the sample collection', async () => {
    await page.getByRole('link', { name: 'Open collection' }).click();
    await expect(pageHeading(page, HEADINGS.sampleCollection)).toBeVisible();
    await expect(page).toHaveURL(/\/collections\/where-ajrakh-meets-kalamkari$/);
  });

  const look = page.getByRole('article', { name: 'Look 01 — The Pink Cape', exact: true });

  await test.step('the editorial view shows LOOK 01 — THE PINK CAPE', async () => {
    const layout = page.getByRole('radiogroup', { name: 'Layout' });
    await layout.getByRole('radio', { name: 'Editorial' }).click();
    await expect(layout.getByRole('radio', { name: 'Editorial' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page).toHaveURL(/[?&]view=editorial/);
    const heading = look.getByRole('heading', { name: 'Look 01 — The Pink Cape', exact: true });
    await expect(heading).toBeVisible();
    // Set in capitals, as on the lookbook pages.
    await expect(heading).toHaveCSS('text-transform', 'uppercase');
  });

  await test.step('remix this look opens the blouse with the look design', async () => {
    await look.getByRole('link', { name: 'Remix this look' }).click();
    await expectStudioReady(page, 'The Pink Cape — remix');
    await expect(page.getByText('Atelier · Cape blouse')).toBeVisible();
    await selectPiece(page, 'Front bodice');
    await openInspectorTab(page, 'Properties');
    // #c93a5c is the Pink Cape body colour in src/assets/lookbook/remixes/look01.js.
    await expect(baseColourField(page)).toContainText('C93A5C');
  });

  expect(consoleErrors).toEqual([]);
});
