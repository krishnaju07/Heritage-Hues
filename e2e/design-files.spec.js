import { test, expect } from './support/fixtures.js';
import { downloadPng } from './support/png.js';
import {
  chooseCard,
  openExportStudioFromMenu,
  openNewDesign,
  skipTourWhenShown,
} from './support/studio.js';
import { ARTBOARD } from '../src/constants/index.js';

test('design files: pattern tile at a chosen size and the full canvas at 2×', async ({
  page,
  consoleErrors,
}) => {
  await skipTourWhenShown(page);
  // A new bookmark has a Print Archive print on its field, which the pattern tile needs. The
  // pro Export Studio is reached from the frame studio's "More actions" menu (EXPERIENCE §3).
  await openNewDesign(page, 'garment=frame-bookmark', 'Untitled bookmark');
  const dialog = await openExportStudioFromMenu(page);
  await dialog.getByRole('tab', { name: 'Design files' }).click();
  const exportButton = dialog.getByRole('button', { name: 'Export PNG', exact: true });

  await test.step('pattern tile at 512 px', async () => {
    await chooseCard(dialog.getByRole('radio', { name: 'Pattern tile', exact: true }));
    const tileSize = dialog.getByRole('textbox', { name: 'Tile size value' });
    await tileSize.fill('512');
    await tileSize.press('Enter');
    await expect(dialog.getByRole('slider', { name: 'Tile size' })).toHaveAttribute(
      'aria-valuenow',
      '512',
    );
    await expect(exportButton).toBeEnabled();
    const file = await downloadPng(page, () => exportButton.click());
    // A seamless tile is "square-ish" (docs/ARCHITECTURE.md §8.3): its long side is the
    // chosen size and the short side is a whole number of repeats.
    expect(Math.max(file.width, file.height)).toBe(512);
    expect(Math.min(file.width, file.height)).toBeGreaterThan(0);
  });

  await test.step('full canvas at 2×', async () => {
    await chooseCard(dialog.getByRole('radio', { name: 'Full canvas', exact: true }));
    await dialog.getByRole('radio', { name: '2×', exact: true }).click();
    await expect(dialog.getByRole('radio', { name: '2×', exact: true })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(exportButton).toBeEnabled();
    const file = await downloadPng(page, () => exportButton.click());
    expect({ width: file.width, height: file.height }).toEqual({
      width: ARTBOARD.width * 2,
      height: ARTBOARD.height * 2,
    });
    expect(file).toMatchObject({ width: 2400, height: 3000 });
  });

  expect(consoleErrors).toEqual([]);
});
