import { test, expect } from './support/fixtures.js';
import { HEADINGS, openPage } from './support/site.js';
import { openNewDesign, saveStatus, skipTourWhenShown } from './support/studio.js';

const KURTA = 'Indigo kurta';
const SAREE = 'Saffron saree';
const RENAMED = 'Madder saree';

/** Open a design's "More actions" menu on the Projects page and pick an item. */
async function designAction(page, designName, item) {
  await page.getByRole('button', { name: `More actions for ${designName}`, exact: true }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

test('projects: search, rename, duplicate and delete with confirmation', async ({
  page,
  consoleErrors,
}) => {
  await skipTourWhenShown(page);

  await test.step('make two designs in the Atelier', async () => {
    for (const [garment, name] of [
      ['kurta', KURTA],
      ['saree', SAREE],
    ]) {
      await openNewDesign(page, `garment=${garment}&name=${encodeURIComponent(name)}`, name);
      await expect(saveStatus(page)).toHaveText('All changes saved');
    }
  });

  await openPage(page, '/projects', HEADINGS.projects);
  const main = page.getByRole('main');
  const tiles = main.getByRole('article');
  const designLink = (name) => main.getByRole('link', { name, exact: true });
  await expect(main.getByText('2 designs', { exact: true })).toBeVisible();
  await expect(tiles).toHaveCount(2);

  await test.step('search narrows the list and can be cleared', async () => {
    const search = page.getByRole('searchbox', { name: 'Search designs' });
    await search.fill('saffron');
    await expect(page).toHaveURL(/[?&]q=saffron/);
    await expect(tiles).toHaveCount(1);
    await expect(designLink(SAREE)).toBeVisible();
    await search.fill('velvet');
    await expect(page.getByRole('heading', { name: 'No designs match' })).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(tiles).toHaveCount(2);
  });

  await test.step('rename a design', async () => {
    await designAction(page, SAREE, 'Rename…');
    const dialog = page.getByRole('dialog', { name: 'Rename design' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill(RENAMED);
    await dialog.getByRole('button', { name: 'Rename' }).click();
    await expect(dialog).toBeHidden();
    await expect(designLink(RENAMED)).toBeVisible();
    await expect(designLink(SAREE)).toHaveCount(0);
  });

  await test.step('duplicate a design', async () => {
    await designAction(page, KURTA, 'Duplicate');
    await expect(designLink(`${KURTA} copy`)).toBeVisible();
    await expect(tiles).toHaveCount(3);
    await expect(main.getByText('3 designs', { exact: true })).toBeVisible();
  });

  await test.step('delete asks first; cancelling keeps the design', async () => {
    await designAction(page, `${KURTA} copy`, 'Delete…');
    const confirm = page.getByRole('alertdialog', { name: `Delete “${KURTA} copy”?` });
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(confirm).toBeHidden();
    await expect(tiles).toHaveCount(3);

    await designAction(page, `${KURTA} copy`, 'Delete…');
    await confirm.getByRole('button', { name: 'Delete design' }).click();
    await expect(confirm).toBeHidden();
    await expect(designLink(`${KURTA} copy`)).toHaveCount(0);
    await expect(tiles).toHaveCount(2);
  });

  await test.step('the changes are stored', async () => {
    await page.reload();
    await expect(tiles).toHaveCount(2);
    await expect(designLink(RENAMED)).toBeVisible();
    await expect(designLink(KURTA)).toBeVisible();
  });

  expect(consoleErrors).toEqual([]);
});
