import { test, expect } from './support/fixtures.js';
import { HEADINGS, openPage } from './support/site.js';
import {
  addMotifToGarment,
  baseColourField,
  expectStudioReady,
  openInspectorTab,
  placedMotifs,
  saveStatus,
  selectPiece,
  setBaseColour,
  skipTour,
} from './support/studio.js';

const INDIGO = '3D5C9E';
const MOTIF = 'Eight-point star';

test('home → new kurta → colour, motif, undo/redo → autosaved and restored after reload', async ({
  page,
  consoleErrors,
}) => {
  await openPage(page, '/', HEADINGS.home);

  await test.step('open the Atelier and pick a garment', async () => {
    await page.getByRole('button', { name: 'Open the Atelier' }).click();
    const dialog = page.getByRole('dialog', { name: 'Start a new design' });
    await expect(dialog).toBeVisible();
    await dialog.getByText('Kurta', { exact: true }).click();
    await expect(dialog.getByRole('radio', { name: /^Kurta/ })).toBeChecked();
    await dialog.getByRole('button', { name: 'Open in the Atelier' }).click();
    await expectStudioReady(page, 'Untitled kurta');
    await expect(page.getByText('Atelier · Kurta')).toBeVisible();
  });

  await test.step('the first-visit tour can be skipped', async () => {
    await skipTour(page);
  });

  await test.step('colour the front body through the inspector', async () => {
    await selectPiece(page, 'Front body');
    await setBaseColour(page, INDIGO);
    await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled();
  });

  await test.step('add a library motif to the garment', async () => {
    await addMotifToGarment(page, 'Ajrakh', MOTIF);
    await openInspectorTab(page, 'Layers');
    await expect(
      placedMotifs(page).getByRole('button', { name: MOTIF, exact: true }),
    ).toBeVisible();
  });

  await test.step('undo removes the motif, redo brings it back', async () => {
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('heading', { name: 'No placed motifs' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Redo' })).toBeEnabled();
    await page.getByRole('button', { name: 'Redo' }).click();
    await expect(
      placedMotifs(page).getByRole('button', { name: MOTIF, exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  await test.step('autosave reports the design as saved', async () => {
    await expect(saveStatus(page)).toHaveText('All changes saved');
    await expect(page.getByRole('banner')).toContainText('Saved just now');
  });

  await test.step('after a reload the design is restored', async () => {
    await page.reload();
    await expectStudioReady(page, 'Untitled kurta');
    await openInspectorTab(page, 'Layers');
    await expect(
      placedMotifs(page).getByRole('button', { name: MOTIF, exact: true }),
    ).toBeVisible();
    await selectPiece(page, 'Front body');
    await openInspectorTab(page, 'Properties');
    await expect(baseColourField(page)).toContainText(INDIGO);
  });

  expect(consoleErrors).toEqual([]);
});
