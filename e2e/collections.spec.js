import { test, expect, waitForRoom } from './support/fixtures.js';
import { HEADINGS, createStepHeading, openPage, pageHeading } from './support/site.js';
import { expectStudioReady, skipTourWhenShown } from './support/studio.js';

const COLLECTION = 'Monsoon Edit';
const LOOK = 'Rain bookmark';
const RENAMED = 'Monsoon bookmark';
const COPY = `${RENAMED} copy`;
const FESTIVE = 'Festive / Occasionwear';

/** Open a look's "More actions" menu in the collection grid and pick an item. */
async function lookAction(page, lookName, item) {
  await page.getByRole('button', { name: `More actions for ${lookName}`, exact: true }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

test('collections: create a collection, file a keepsake in it, rename, duplicate, filter, switch views, delete', async ({
  page,
  consoleErrors,
}) => {
  await skipTourWhenShown(page);
  await openPage(page, '/collections', HEADINGS.collections);
  const looks = page.getByRole('list', { name: 'Looks' });
  const lookTiles = looks.getByRole('article');

  await test.step('create a collection', async () => {
    await expect(page.getByRole('heading', { name: 'No collections yet' })).toBeVisible();
    await page.getByRole('button', { name: 'New collection', exact: true }).click();
    const form = page.getByRole('dialog', { name: 'New collection' });
    await form.getByRole('textbox', { name: 'Name' }).fill(COLLECTION);
    await form.getByRole('button', { name: 'Create collection' }).click();
    await expect(pageHeading(page, COLLECTION)).toBeVisible();
    await expect(page).toHaveURL(/\/collections\/col_[a-z0-9]+$/);
    await expect(page.getByRole('heading', { name: 'No looks yet' })).toBeVisible();
  });

  await test.step('"Create the first look" leads visitors to the keepsake flow', async () => {
    const collectionUrl = page.url();
    await page.getByRole('button', { name: 'Create the first look' }).click();
    await expect(createStepHeading(page, 'question')).toBeVisible();
    await expect(page).toHaveURL(/\/create$/);
    await page.goto(collectionUrl);
    await waitForRoom(page, pageHeading(page, COLLECTION));
  });

  await test.step('a keepsake made for the collection is filed in it', async () => {
    const collectionId = new URL(page.url()).pathname.split('/').pop();
    await page.goto(
      `/studio/new?garment=frame-bookmark&collection=${collectionId}&name=${encodeURIComponent(LOOK)}`,
    );
    await expectStudioReady(page, LOOK);
    await page.goBack();
    await waitForRoom(page, pageHeading(page, COLLECTION));
    await expect(lookTiles).toHaveCount(1);
    await expect(looks.getByRole('link', { name: LOOK, exact: true })).toBeVisible();
  });

  await test.step('rename the look', async () => {
    await lookAction(page, LOOK, 'Rename…');
    const dialog = page.getByRole('dialog', { name: 'Rename look' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill(RENAMED);
    await dialog.getByRole('button', { name: 'Rename' }).click();
    await expect(dialog).toBeHidden();
    await expect(looks.getByRole('link', { name: RENAMED, exact: true })).toBeVisible();
    await expect(looks.getByRole('link', { name: LOOK, exact: true })).toHaveCount(0);
  });

  await test.step('duplicate it', async () => {
    await lookAction(page, RENAMED, 'Duplicate');
    await expect(lookTiles).toHaveCount(2);
    await expect(looks.getByRole('link', { name: COPY, exact: true })).toBeVisible();
  });

  await test.step('give the copy a season and filter by it', async () => {
    await lookAction(page, COPY, 'Edit look details…');
    const dialog = page.getByRole('dialog', { name: COPY });
    await dialog.getByRole('combobox', { name: 'Season' }).click();
    await page.getByRole('option', { name: FESTIVE }).click();
    await dialog.getByRole('button', { name: 'Save details' }).click();
    await expect(dialog).toBeHidden();

    const seasons = page.getByRole('group', { name: 'Filter by season' });
    await expect(seasons.getByRole('button', { name: /^All seasons/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await seasons.getByRole('button', { name: new RegExp(`^${FESTIVE}`) }).click();
    await expect(page).toHaveURL(/[?&]season=festive/);
    await expect(lookTiles).toHaveCount(1);
    await expect(looks.getByRole('link', { name: COPY, exact: true })).toBeVisible();
    await seasons.getByRole('button', { name: /^All seasons/ }).click();
    await expect(lookTiles).toHaveCount(2);
  });

  await test.step('switch between the grid and editorial views', async () => {
    const layout = page.getByRole('radiogroup', { name: 'Layout' });
    await layout.getByRole('radio', { name: 'Editorial' }).click();
    await expect(page).toHaveURL(/[?&]view=editorial/);
    await expect(looks).toHaveCount(0);
    await expect(
      page.getByRole('heading', { name: `Look 01 — ${RENAMED}`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: `Look 02 — ${COPY}`, exact: true }),
    ).toBeVisible();
    await layout.getByRole('radio', { name: 'Grid' }).click();
    await expect(lookTiles).toHaveCount(2);
  });

  await test.step('delete the copy after confirming', async () => {
    await lookAction(page, COPY, 'Delete…');
    const confirm = page.getByRole('alertdialog', { name: `Delete “${COPY}”?` });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Delete design' }).click();
    await expect(confirm).toBeHidden();
    await expect(lookTiles).toHaveCount(1);
    await expect(looks.getByRole('link', { name: COPY, exact: true })).toHaveCount(0);
  });

  expect(consoleErrors).toEqual([]);
});
