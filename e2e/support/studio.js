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
