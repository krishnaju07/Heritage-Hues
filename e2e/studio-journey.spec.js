import { test, expect } from './support/fixtures.js';
import { HEADINGS, createStepHeading, frameChoice, openPage } from './support/site.js';
import { downloadPng } from './support/png.js';
import {
  BUILDING_BLOCKS,
  KEEPSAKE_SIGNATURE,
  addMotifToGarment,
  baseColourField,
  expectStudioReady,
  frameTourDialog,
  historyButton,
  libraryTile,
  openInspectorTab,
  openKeepIt,
  openLibrarySection,
  openNewDesign,
  placedMotifs,
  saveStatus,
  selectPiece,
  setBaseColour,
  skipFrameTour,
  skipTour,
} from './support/studio.js';

const KEEPSAKE = 'Untitled bookmark';
const PRINT = 'Multicolour Star Tile';
const MOTIF = 'Eight-point star';
const STORY = 'Nilaya earth';

/** The placed motif as the Composition building block lists it. */
function composedMotif(page) {
  return page
    .getByRole('complementary', { name: 'Composition' })
    .getByRole('region', { name: 'Motifs · front' })
    .getByRole('button', { name: MOTIF, exact: true });
}

/** A colour story in the Colour stories building block. */
function colourStory(page, name) {
  return page
    .getByRole('complementary', { name: 'Colour stories' })
    .getByRole('list', { name: 'Colour stories' })
    .getByRole('button', { name: new RegExp(`^${name} `) });
}

test('visitor journey: home → start creating → bookmark → prints, motifs, colour stories, undo/redo → keep it → 600 × 1800 PNG, kept after reload', async ({
  page,
  consoleErrors,
}) => {
  await openPage(page, '/', HEADINGS.home);

  await test.step('"Start creating" asks the question, "Yes" opens the frame chooser', async () => {
    await page.getByRole('banner').getByRole('link', { name: 'Start creating' }).click();
    await expect(createStepHeading(page, 'question')).toBeVisible();
    await expect(page).toHaveURL(/\/create$/);
    await page.getByRole('button', { name: 'Yes, let’s make one' }).click();
    await expect(createStepHeading(page, 'chooser')).toBeVisible();
    await expect(page).toHaveURL(/\/create\?step=choose$/);
  });

  await test.step('choosing the bookmark opens the frame studio', async () => {
    await expect(frameChoice(page, 'Bookmark')).toHaveAttribute(
      'href',
      '/studio/new?garment=frame-bookmark',
    );
    await frameChoice(page, 'Bookmark').click();
    await expectStudioReady(page, KEEPSAKE);
    await expect(page.getByText('Atelier · Bookmark')).toBeVisible();
  });

  await test.step('the rail holds the five building blocks; the first-visit coach mark explains them', async () => {
    const rail = page.getByRole('navigation', { name: 'Library sections' }).getByRole('button');
    await expect(rail).toHaveCount(BUILDING_BLOCKS.length);
    for (const [index, block] of BUILDING_BLOCKS.entries()) {
      await expect(rail.nth(index)).toHaveAccessibleName(block.name);
    }
    await expect(frameTourDialog(page)).toContainText(BUILDING_BLOCKS[0].description);
    await skipFrameTour(page);
  });

  await test.step('Prints: print an archive pattern on the field', async () => {
    const panel = await openLibrarySection(page, 'Prints');
    await expect(panel).toContainText('Mix and match different patterns.');
    await expect(historyButton(page, 'Undo')).toBeDisabled();
    await libraryTile(panel, PRINT).click();
    await expect(historyButton(page, 'Undo')).toBeEnabled();
  });

  await test.step('Motifs: place a motif on the frame', async () => {
    const panel = await openLibrarySection(page, 'Motifs');
    await libraryTile(panel, MOTIF).click();
    await openLibrarySection(page, 'Composition');
    await expect(composedMotif(page)).toBeVisible();
  });

  await test.step('Colour stories: recolour the frame', async () => {
    const panel = await openLibrarySection(page, 'Colour stories');
    await expect(panel).toContainText(BUILDING_BLOCKS[1].description);
    await colourStory(page, STORY).click();
    await expect(colourStory(page, STORY)).toHaveAttribute('aria-pressed', 'true');
  });

  await test.step('undo takes the colour story back, redo restores it', async () => {
    await historyButton(page, 'Undo').click();
    await expect(colourStory(page, STORY)).toHaveAttribute('aria-pressed', 'false');
    await expect(historyButton(page, 'Redo')).toBeEnabled();
    await historyButton(page, 'Redo').click();
    await expect(colourStory(page, STORY)).toHaveAttribute('aria-pressed', 'true');
    await expect(historyButton(page, 'Redo')).toBeDisabled();
    await expect(saveStatus(page)).toHaveText('All changes saved');
  });

  await test.step('Keep it shows the size and the signature sentence, and downloads 600 × 1800', async () => {
    const dialog = await openKeepIt(page);
    await expect(dialog).toContainText('Bookmark · 600 × 1800 px');
    await expect(dialog.getByText(KEEPSAKE_SIGNATURE, { exact: true })).toBeVisible();
    const file = await downloadPng(page, () =>
      dialog.getByRole('button', { name: 'Download PNG', exact: true }).click(),
    );
    expect({ width: file.width, height: file.height }).toEqual({ width: 600, height: 1800 });
    expect(file.fileName).toMatch(/\.png$/);
    await expect(dialog.getByRole('status')).toContainText(
      `Your bookmark is downloading: ${file.fileName}`,
    );
    await dialog.getByRole('button', { name: 'Keep designing' }).click();
    await expect(dialog).toBeHidden();
  });

  const studioUrl = page.url();

  await test.step('after a reload the keepsake is restored', async () => {
    await page.reload();
    await expectStudioReady(page, KEEPSAKE);
    await expect(frameTourDialog(page), 'the coach marks show on the first visit only').toHaveCount(0);
    await openLibrarySection(page, 'Composition');
    await expect(composedMotif(page)).toBeVisible();
    await openLibrarySection(page, 'Colour stories');
    await expect(colourStory(page, STORY)).toHaveAttribute('aria-pressed', 'true');
  });

  await test.step('it is listed under "Your keepsakes" and reopens from there', async () => {
    await openPage(page, '/projects', HEADINGS.projects);
    const main = page.getByRole('main');
    await expect(main.getByText('1 keepsake', { exact: true })).toBeVisible();
    await expect(main.getByRole('article', { name: KEEPSAKE })).toContainText('Bookmark');
    await main.getByRole('link', { name: KEEPSAKE, exact: true }).click();
    await expectStudioReady(page, KEEPSAKE);
    expect(page.url()).toBe(studioUrl);
    await openLibrarySection(page, 'Composition');
    await expect(composedMotif(page)).toBeVisible();
  });

  expect(consoleErrors).toEqual([]);
});

/*
 * The garment studio is hidden from visitors (FEATURES.garmentStudio = false) but still opens
 * from a direct link for internal use (docs/EXPERIENCE.md §4).
 */
test('internal garment studio by direct link: colour, motif, undo/redo, autosaved and restored', async ({
  page,
  consoleErrors,
}) => {
  const INDIGO = '3D5C9E';
  await openNewDesign(page, 'garment=kurta', 'Untitled kurta');
  await expect(page.getByText('Atelier · Kurta')).toBeVisible();
  await skipTour(page);

  await test.step('colour the front body through the inspector', async () => {
    await selectPiece(page, 'Front body');
    await setBaseColour(page, INDIGO);
    await expect(historyButton(page, 'Undo')).toBeEnabled();
  });

  await test.step('add a library motif, undo removes it, redo brings it back', async () => {
    await addMotifToGarment(page, 'Ajrakh', MOTIF);
    await openInspectorTab(page, 'Layers');
    await expect(placedMotifs(page).getByRole('button', { name: MOTIF, exact: true })).toBeVisible();
    await historyButton(page, 'Undo').click();
    await expect(page.getByRole('heading', { name: 'No placed motifs' })).toBeVisible();
    await historyButton(page, 'Redo').click();
    await expect(placedMotifs(page).getByRole('button', { name: MOTIF, exact: true })).toBeVisible();
    await expect(historyButton(page, 'Redo')).toBeDisabled();
  });

  await test.step('autosaved, and restored after a reload', async () => {
    await expect(saveStatus(page)).toHaveText('All changes saved');
    await page.reload();
    await expectStudioReady(page, 'Untitled kurta');
    await openInspectorTab(page, 'Layers');
    await expect(placedMotifs(page).getByRole('button', { name: MOTIF, exact: true })).toBeVisible();
    await selectPiece(page, 'Front body');
    await openInspectorTab(page, 'Properties');
    await expect(baseColourField(page)).toContainText(INDIGO);
  });

  expect(consoleErrors).toEqual([]);
});
