import { test, expect } from './support/fixtures.js';
import { downloadPng } from './support/png.js';
import {
  chooseCard,
  openExportStudio,
  openNewDesign,
  skipTourWhenShown,
} from './support/studio.js';
import { getKeepsakeFormat } from '../src/assets/keepsakes/formats.js';

/** Words that would mean the switched-off print-ready or payment features leaked into the UI. */
const PAID_FEATURE_TEXT =
  /print-ready|print ready|300\s*dpi|\bpdf\b|payment|checkout|purchase|price|pay now|email/i;

test('keepsakes: bookmark and phone wallpaper download at their digital sizes, free tier only', async ({
  page,
  consoleErrors,
}) => {
  await skipTourWhenShown(page);
  await openNewDesign(page, 'garment=kurta', 'Untitled kurta');
  const dialog = await openExportStudio(page);
  await dialog.getByRole('tab', { name: 'Keepsakes' }).click();
  await expect(dialog.getByRole('tab', { name: 'Keepsakes' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const footer = dialog.getByRole('contentinfo');
  const downloadButton = dialog.getByRole('button', { name: 'Download PNG', exact: true });

  await test.step('bookmark with a template and a "Designed by" line', async () => {
    const bookmark = getKeepsakeFormat('bookmark').digital;
    await chooseCard(dialog.getByRole('radio', { name: /^Bookmark/ }));
    await chooseCard(dialog.getByRole('radio', { name: 'Plate', exact: true }));
    await dialog.getByRole('textbox', { name: 'Designed by (optional)' }).fill('Asha Menon');
    await expect(footer).toContainText(
      `Bookmark · ${bookmark.width} × ${bookmark.height} px · PNG`,
    );
    await expect(downloadButton).toBeEnabled();
    const file = await downloadPng(page, () => downloadButton.click());
    expect({ width: file.width, height: file.height }).toEqual(bookmark);
    expect(file.fileName).toMatch(/\.png$/);
  });

  await test.step('phone wallpaper', async () => {
    const wallpaper = getKeepsakeFormat('wallpaper').digital;
    expect(wallpaper).toEqual({ width: 1290, height: 2796 });
    await chooseCard(dialog.getByRole('radio', { name: /^Phone wallpaper/ }));
    await chooseCard(dialog.getByRole('radio', { name: 'Heirloom', exact: true }));
    // The footer now reports the previous download, so the preview caption names the size.
    await expect(
      dialog.getByRole('figure', { name: 'Phone wallpaper · 1290 × 2796 px' }),
    ).toBeVisible();
    await expect(downloadButton).toBeEnabled();
    const file = await downloadPng(page, () => downloadButton.click());
    expect({ width: file.width, height: file.height }).toEqual(wallpaper);
    await expect(footer).toContainText(`Downloaded ${file.fileName}`);
  });

  await test.step('no print-ready, payment or email UI while those features are off', async () => {
    await expect(dialog.getByRole('heading', { name: 'Quality' })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: /PDF/ })).toHaveCount(0);
    await expect(dialog).not.toContainText(PAID_FEATURE_TEXT);
  });

  expect(consoleErrors).toEqual([]);
});
