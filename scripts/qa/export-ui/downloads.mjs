#!/usr/bin/env node
/**
 * Export Studio download check: opens the export-studio lab view, triggers real downloads
 * and verifies each downloaded file (PNG pixel size from the IHDR chunk, ZIP entries).
 *
 *   node scripts/qa/export-ui/downloads.mjs [--base=http://localhost:5173] [--out=<dir>] [--garment=kurta] [--theme=dark]
 *
 * Exit code 1 when any check fails or the page logs console errors.
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const flag = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = flag('base', 'http://localhost:5173');
const outDir = resolve(flag('out', join(tmpdir(), 'export-ui-downloads')));
const garment = flag('garment', 'kurta');
const theme = flag('theme', 'light');
mkdirSync(outDir, { recursive: true });

/** Width/height from a PNG's IHDR chunk. */
function pngSize(buffer) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (signature.some((byte, i) => buffer[i] !== byte)) return null;
  if (buffer.toString('latin1', 12, 16) !== 'IHDR') return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/** Entry names and sizes of each PNG inside a stored ZIP (local headers). */
function zipEntries(buffer) {
  const entries = [];
  let offset = 0;
  while (offset + 30 <= buffer.length && buffer.readUInt32LE(offset) === 0x04034b50) {
    const size = buffer.readUInt32LE(offset + 18);
    const nameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    const name = buffer.toString('utf8', offset + 30, offset + 30 + nameLength);
    const dataStart = offset + 30 + nameLength + extraLength;
    entries.push({ name, png: pngSize(buffer.subarray(dataStart, dataStart + 32)) });
    offset = dataStart + size;
  }
  return entries;
}

const failures = [];
const logs = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(label);
};

/** Choose a radio the way people do: click its card (native radios) or the segment itself. */
async function choose(radio) {
  const isNative = await radio.evaluate((el) => el.tagName === 'INPUT');
  if (isNative) await radio.locator('xpath=ancestor::label[1]').click();
  else await radio.click();
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
page.on('console', (m) => m.type() === 'error' && logs.push(`[console.error] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

/** Click a button and capture the download it starts. */
async function download(buttonName, fileLabel) {
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    page.getByRole('button', { name: buttonName, exact: true }).click(),
  ]);
  const target = join(outDir, `${fileLabel}-${file.suggestedFilename()}`);
  await file.saveAs(target);
  return { name: file.suggestedFilename(), buffer: readFileSync(target), path: target };
}

try {
  await page.goto(`${base}/lab.html?view=export-studio&garment=${garment}&open=keepsakes&theme=${theme}`, {
    waitUntil: 'networkidle',
    timeout: 45_000,
  });
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 20_000 });

  // 1. Keepsake: default format (bookmark, 600 × 1800).
  await choose(dialog.getByRole('radio', { name: /Bookmark/ }));
  const bookmark = await download('Download PNG', 'keepsake');
  const bookmarkSize = pngSize(bookmark.buffer);
  check('keepsake bookmark is a PNG', Boolean(bookmarkSize), bookmark.name);
  check('keepsake bookmark is 600 × 1800', bookmarkSize?.width === 600 && bookmarkSize?.height === 1800, JSON.stringify(bookmarkSize));

  // 2. Keepsake: social card (1080 × 1350).
  await choose(dialog.getByRole('radio', { name: /Social card/ }));
  const card = await download('Download PNG', 'keepsake');
  const cardSize = pngSize(card.buffer);
  check('social card is 1080 × 1350', cardSize?.width === 1080 && cardSize?.height === 1350, JSON.stringify(cardSize));

  // 2b. Every format as one ZIP: 9 PNGs at their digital sizes.
  const pack = await download('Download all formats', 'pack');
  const packEntries = zipEntries(pack.buffer);
  const expected = { bookmark: [600, 1800], postcard: [1800, 1200], 'mini-print': [1500, 2100], magnet: [1080, 1080], 'a5-print': [1240, 1748], 'a4-print': [1240, 1754], wallpaper: [1290, 2796], 'social-card': [1080, 1350], story: [1080, 1920] };
  check('keepsake pack is a ZIP of 9 PNGs', pack.name.endsWith('.zip') && packEntries.length === 9, `${pack.name}: ${packEntries.length} entries`);
  const wrong = Object.entries(expected).filter(([id, [w, h]]) => !packEntries.some((e) => e.name.includes(`-${id}-`) && e.png?.width === w && e.png?.height === h));
  check('every pack entry has its format size', wrong.length === 0, wrong.map(([id]) => id).join(', ') || 'all sizes match');

  // 3. Print-ready controls must not exist while FEATURES.printReadyKeepsakes is false.
  const printText = await dialog.getByText(/print-ready|300 dpi|bleed|upgrade|buy|price/i).count();
  check('no print-ready or payment UI at launch', printText === 0, `${printText} matches`);

  // 4. Design files: full canvas, front, 1× → 1200 × 1500.
  await dialog.getByRole('tab', { name: 'Design files' }).click();
  await choose(dialog.getByRole('radio', { name: /Full canvas/ }));
  await choose(dialog.getByRole('radio', { name: '1×' }));
  await choose(dialog.getByRole('radio', { name: 'Front', exact: true }));
  const canvasFile = await download('Export PNG', 'canvas');
  const canvasSize = pngSize(canvasFile.buffer);
  check('canvas 1× is 1200 × 1500', canvasSize?.width === 1200 && canvasSize?.height === 1500, `${canvasFile.name} ${JSON.stringify(canvasSize)}`);

  // 5. Full canvas at 2× → 2400 × 3000.
  await choose(dialog.getByRole('radio', { name: '2×' }));
  const canvas2x = await download('Export PNG', 'canvas');
  const canvas2xSize = pngSize(canvas2x.buffer);
  check('canvas 2× is 2400 × 3000', canvas2xSize?.width === 2400 && canvas2xSize?.height === 3000, JSON.stringify(canvas2xSize));

  // 6. Pattern tile at the default 1024 px (long side).
  const tileRadio = dialog.getByRole('radio', { name: /Pattern tile/ });
  if (await tileRadio.isEnabled()) {
    await choose(tileRadio);
    const tile = await download('Export PNG', 'tile');
    const tileSize = pngSize(tile.buffer);
    check('pattern tile long side is 1024', Math.max(tileSize?.width ?? 0, tileSize?.height ?? 0) === 1024, `${tile.name} ${JSON.stringify(tileSize)}`);
  } else {
    check('pattern tile available for the sample garment', false, 'radio disabled');
  }

  // 7. Presentation: one sheet (unfiled) 1920 × 1080 at 1×.
  await choose(dialog.getByRole('radio', { name: /Collection presentation/ }));
  await choose(dialog.getByRole('radio', { name: '1×' }));
  const sheet = await download(/^Export/, 'presentation');
  if (sheet.name.endsWith('.zip')) {
    const entries = zipEntries(sheet.buffer);
    check('presentation zip has sheets', entries.length > 0, entries.map((e) => `${e.name} ${JSON.stringify(e.png)}`).join(', '));
    check('presentation sheets are 1920 × 1080', entries.every((e) => e.png?.width === 1920 && e.png?.height === 1080));
  } else {
    const size = pngSize(sheet.buffer);
    check('presentation sheet is 1920 × 1080', size?.width === 1920 && size?.height === 1080, `${sheet.name} ${JSON.stringify(size)}`);
  }

  const status = await dialog.locator('[aria-live]').allInnerTexts();
  check('aria-live status reports the last export', status.some((text) => /saved|downloaded|ready/i.test(text)), status.join(' | '));

  // 8. Filed look: the whole three-look collection as a cover plus one sheet per look, zipped.
  await page.goto(`${base}/lab.html?view=export-studio&garment=${garment}&open=files&filed=1&theme=${theme}`, { waitUntil: 'networkidle', timeout: 45_000 });
  await dialog.waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1500);
  await choose(dialog.getByRole('radio', { name: /Collection presentation/ }));
  await choose(dialog.getByRole('radio', { name: '1×' }));
  const zip = await download(/^Export \d+ sheets$/, 'collection');
  const sheets = zipEntries(zip.buffer);
  check('collection presentation is a ZIP of cover + 3 looks', zip.name.endsWith('.zip') && sheets.length === 4, `${zip.name}: ${sheets.map((e) => e.name).join(', ')}`);
  check('collection sheets are 1920 × 1080', sheets.length > 0 && sheets.every((e) => e.png?.width === 1920 && e.png?.height === 1080));
} catch (error) {
  failures.push(`script: ${error.message}`);
  console.log(`FAIL  script — ${error.message}`);
} finally {
  await browser.close();
}

console.log(logs.length ? logs.join('\n') : 'no console errors');
console.log(`downloads in ${outDir}`);
if (failures.length || logs.length) process.exitCode = 1;
