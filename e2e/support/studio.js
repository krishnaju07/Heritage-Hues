import { expect, waitForRoom } from './fixtures.js';

/*
 * Helpers for the Atelier (studio) routes. Every locator is role-based and uses the labels
 * people see or hear, so a failing helper points at a real UI change.
 */

/** The studio's page heading: "<design name> — Atelier" (visually hidden, always present). */
export function studioHeading(page, name) {
  return page.getByRole('heading', { level: 1, name: name ? `${name} — Atelier` : /— Atelier$/ });
}

/**
 * Wait until a design is open in the studio: URL /studio/<id>, page heading, canvas.
 * @param {import('@playwright/test').Page} page
 * @param {string} [name] expected design name
 */
export async function expectStudioReady(page, name) {
  await waitForRoom(page, studioHeading(page, name));
  await expect(page).toHaveURL(/\/studio\/prj_[a-z0-9]+$/);
  await expect(page.getByRole('application', { name: /design canvas/ })).toBeVisible();
}

/** Open /studio/new with a query string and wait for the created design. */
export async function openNewDesign(page, query, name) {
  await page.goto(`/studio/new?${query}`);
  await expectStudioReady(page, name);
}

/** The first-visit coach mark, step 1 ("Pick a motif"). */
export function tourDialog(page) {
  return page.getByRole('dialog', { name: 'Pick a motif' });
}

/** Wait for the first-visit tour and skip it. */
export async function skipTour(page) {
  const tour = tourDialog(page);
  await expect(tour).toBeVisible();
  await tour.getByRole('button', { name: 'Skip tour' }).click();
  await expect(tour).toBeHidden();
}

/**
 * For tests that are not about the tour: whenever the tour shows up before an action,
 * skip it (it starts ~1 s after the studio is ready on a first visit).
 */
export async function skipTourWhenShown(page) {
  await page.addLocatorHandler(page.getByRole('button', { name: 'Skip tour' }), async (button) => {
    await button.click();
  });
}

/** The docked inspector (desktop) or the inspector inside the phone sheet. */
export function inspector(page) {
  return page.getByRole('complementary', { name: 'Inspector' });
}

/** Switch the inspector to "Properties" or "Layers". */
export async function openInspectorTab(page, name) {
  const tab = inspector(page).getByRole('tab', { name });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
}

/** Select a garment piece from the Layers tab (front view). */
export async function selectPiece(page, label) {
  await openInspectorTab(page, 'Layers');
  const piece = inspector(page)
    .getByRole('list', { name: 'Garment pieces on the front view' })
    .getByRole('button', { name: label, exact: true });
  await piece.click();
  await expect(piece).toHaveAttribute('aria-pressed', 'true');
}

/** The "Base colour" field of the selected piece (Properties tab). */
export function baseColourField(page) {
  return inspector(page).getByRole('button', { name: 'Base colour', exact: true });
}

/** Type a hex colour into the selected piece's base colour picker. */
export async function setBaseColour(page, hex) {
  await openInspectorTab(page, 'Properties');
  const field = baseColourField(page);
  await field.click();
  const input = page.getByRole('textbox', { name: 'Hex colour' });
  await input.fill(hex.replace('#', ''));
  await input.press('Enter');
  await expect(field).toContainText(hex.replace('#', '').toUpperCase());
  await page.keyboard.press('Escape');
  await expect(input).toBeHidden();
}

/** Placed motifs listed in the Layers tab for the front view. */
export function placedMotifs(page) {
  return inspector(page).getByRole('list', { name: 'Placed motifs on the front view, top first' });
}

/**
 * Open a library section from the desktop rail (without toggling it shut when it is
 * already open) and return the section panel.
 */
export async function openLibrarySection(page, section) {
  const railButton = page
    .getByRole('navigation', { name: 'Library sections' })
    .getByRole('button', { name: section, exact: true });
  if ((await railButton.getAttribute('aria-pressed')) !== 'true') await railButton.click();
  await expect(railButton).toHaveAttribute('aria-pressed', 'true');
  return page.getByRole('complementary', { name: section });
}

/** Place a library motif on the garment through the tile's "More" menu → "Add to garment". */
export async function addMotifToGarment(page, section, motif) {
  const panel = await openLibrarySection(page, section);
  await panel.getByRole('button', { name: `More for ${motif}` }).click();
  await page.getByRole('menuitem', { name: 'Add to garment' }).click();
}

/**
 * Undo or Redo in the studio top bar's History group (a toast can carry its own "Undo"
 * button, so the bare name is not unique).
 * @param {import('@playwright/test').Page} page
 * @param {'Undo'|'Redo'} name
 */
export function historyButton(page, name) {
  return page
    .getByRole('banner')
    .getByRole('group', { name: 'History' })
    .getByRole('button', { name, exact: true });
}

/** The live autosave status in the studio top bar ("All changes saved" once stored). */
export function saveStatus(page) {
  return page.getByRole('banner').getByRole('status');
}

/** The Export Studio dialog (named after the design; found by its tab list). */
export function exportDialog(page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('tablist', { name: 'Export type' }) });
}

/**
 * Choose an Export Studio choice card (format, template, target). Its radio is visually
 * hidden under the card's artwork, so the card itself is pressed, as a person would.
 * @param {import('@playwright/test').Locator} radio
 */
export async function chooseCard(radio) {
  await radio.locator('xpath=ancestor::label[1]').click();
  await expect(radio).toBeChecked();
}

/** Open the Export Studio from the top bar. */
export async function openExportStudio(page) {
  await page.getByRole('button', { name: 'Keep & export' }).click();
  const dialog = exportDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

/*
 * Frame studio (docs/EXPERIENCE.md §0, §3): the keepsake editor visitors use. Its rail holds
 * the five creative building blocks; the top bar's primary action is "Keep it".
 */

/** The five building blocks, in the client's order, with the client's descriptions. */
export const BUILDING_BLOCKS = Object.freeze([
  { name: 'Motifs', description: 'Choose individual floral, geometric and heritage-inspired elements.' },
  { name: 'Colour stories', description: 'Experiment with indigo, ochre, terracotta and other palettes.' },
  { name: 'Borders', description: 'Add, remove or replace decorative borders.' },
  { name: 'Prints', description: 'Mix and match different patterns.' },
  { name: 'Composition', description: 'Arrange elements and see your interpretation come alive.' },
]);

/** The sentence shown when keeping a keepsake and printed on every download (client copy). */
export const KEEPSAKE_SIGNATURE = 'The inspiration is ours. The expression is yours.';

/** The frame studio's first-visit coach mark, step 1 (the Motifs building block). */
export function frameTourDialog(page) {
  return page.getByRole('dialog', { name: 'Motifs' });
}

/** Wait for the frame studio's first-visit tour and skip it. */
export async function skipFrameTour(page) {
  const tour = frameTourDialog(page);
  await expect(tour).toBeVisible();
  await tour.getByRole('button', { name: 'Skip tour' }).click();
  await expect(tour).toBeHidden();
}

/** A library tile (motif, print), found by the name it starts with: "Rosette. Press to …". */
export function libraryTile(panel, name) {
  return panel.getByRole('button', { name: new RegExp(`^${name}\\. `) });
}

/** The Keep it dialog (named after the keepsake; found by its Download PNG button). */
export function keepItDialog(page) {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Download PNG', exact: true }) });
}

/** Press "Keep it" in the frame studio's top bar and wait for its dialog's preview. */
export async function openKeepIt(page) {
  await page.getByRole('banner').getByRole('button', { name: 'Keep it', exact: true }).click();
  const dialog = keepItDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('img', { name: /^Preview of your / })).toBeVisible();
  return dialog;
}

/** Open the pro Export Studio from the frame studio's "More actions" menu. */
export async function openExportStudioFromMenu(page) {
  await page.getByRole('banner').getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Export Studio' }).click();
  const dialog = exportDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}
