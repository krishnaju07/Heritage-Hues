import { test, expect } from './support/fixtures.js';
import { downloadPng } from './support/png.js';
import { openExportStudio, openNewDesign, skipTourWhenShown } from './support/studio.js';
import { getKeepsakeFormat } from '../src/assets/keepsakes/formats.js';

/** Words that would mean the switched-off print-ready or payment features leaked into the UI. */
const PAID_FEATURE_TEXT = /print-ready|print ready|300\s*dpi|\bpdf\b|payment|checkout|purchase|price|pay now|email/i;

test('keepsakes: bookmark and phone wallpaper download at their digital sizes, free tier only', async ({
  page,
  consoleErrors,
}) => {
  await skipTourWhenShown(page);
  await openNewDesign(page, 'garment=kurta', 'Untitled kurta');
  const dialog = await openExportStudio(page);
  await dialog.getByRole('tab', { name: 'Keepsakes' }).click();
  await expect(dialog.getByRole('tab', { name: 'Keepsakes' })).toHaveAttribute('aria-selected', 'true');
  const footer = dialog.getByRole('contentinfo');
  const downloadButton = dialog.getByRole('button', { name: 'Download PNG', exact: true });

  await test.step('bookmark with a template and a "Designed by" line', async () => {
    const bookmark = getKeepsakeFormat('bookmark').digital;
    await dialog.getByRole('radio', { name: /^Bookmark/ }).check();
    await dialog.getByRole('radio', { name: 'Plate', exact: true }).check();
    await dialog.getByRole('textbox', { name: 'Designed by (optional)' }).fill('Asha Menon');
    await expect(footer).toContainText(`Bookmark · ${bookmark.width} × ${bookmark.height} px · PNG`);
    await expect(downloadButton).toBeEnabled();
    const file = await downloadPng(page, () => downloadButton.click());
    expect({ width: file.width, height: file.height }).toEqual(bookmark);
    expect(file.fileName).toMatch(/\.png$/);
  });

  await test.step('phone wallpaper', async () => {
    const wallpaper = getKeepsakeFormat('wallpaper').digital;
    expect(wallpaper).toEqual({ width: 1290, height: 2796 });
    await dialog.getByRole('radio', { name: /^Phone wallpaper/ }).check();
    await dialog.getByRole('radio', { name: 'Heirloom', exact: true }).check();
    await expect(footer).toContainText('Phone wallpaper · 1290 × 2796 px · PNG');
    await expect(downloadButton).toBeEnabled();
    const file = await downloadPng(page, () => downloadButton.click());
    expect({ width: file.width, height: file.height }).toEqual(wallpaper);
  });

  await test.step('no print-ready, payment or email UI while those features are off', async () => {
    await expect(dialog.getByRole('heading', { name: 'Quality' })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: /PDF/ })).toHaveCount(0);
    await expect(dialog).not.toContainText(PAID_FEATURE_TEXT);
  });

  expect(consoleErrors).toEqual([]);
});
