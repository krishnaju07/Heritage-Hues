#!/usr/bin/env node
/**
 * Export Studio state check: the size guard (front + back at 4× is over the pixel cap),
 * a running export with its progress bar and Cancel, the cancelled status, and the
 * filed-collection presentation. Saves screenshots of each state.
 *
 *   node scripts/qa/export-ui/states.mjs <screenshotDir> [--theme=dark]
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [outArg, ...rest] = process.argv.slice(2);
const outDir = resolve(outArg ?? 'export-ui-states');
mkdirSync(outDir, { recursive: true });
const theme = rest.find((a) => a.startsWith('--theme='))?.slice(8) ?? 'light';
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
const shot = (name) => page.screenshot({ path: join(outDir, `${theme}-${name}.png`) });

try {
  await page.goto(`http://localhost:5173/lab.html?view=export-studio&garment=saree&open=files&theme=${theme}`, { waitUntil: 'networkidle', timeout: 45_000 });
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 20_000 });
  await page.waitForTimeout(3000);

  // Size guard: both views at 4× = 9600 × 6000 px.
  await choose(dialog.getByRole('radio', { name: 'Both' }));
  await choose(dialog.getByRole('radio', { name: '4×' }));
  await page.waitForTimeout(2500);
  const exportButton = dialog.getByRole('button', { name: 'Export PNG' });
  check('export is disabled over the pixel cap', await exportButton.isDisabled());
  const guard = await dialog.getByText(/more than the 40 MP limit/).count();
  check('the size guard explains what to change', guard > 0);
  await shot('size-guard');

  // Large single view: the progress state paints before the render starts, then it downloads.
  await choose(dialog.getByRole('radio', { name: 'Front', exact: true }));
  await choose(dialog.getByRole('radio', { name: '3×' }));
  const largeHint = await dialog.getByText(/large file/).count();
  check('large exports warn before starting', largeHint > 0);
  const [large] = await Promise.all([page.waitForEvent('download', { timeout: 120_000 }), exportButton.click()]);
  check('3× canvas downloads', /front-3x\.png$/.test(large.suggestedFilename()), large.suggestedFilename());

  // Progress + Cancel on the keepsake pack (it yields between formats).
  await dialog.getByRole('tab', { name: 'Keepsakes' }).click();
  await page.waitForTimeout(2500);
  await dialog.getByRole('button', { name: 'Download all formats' }).click();
  const progress = dialog.getByRole('progressbar');
  await progress.first().waitFor({ timeout: 10_000 });
  check('a determinate progress bar with a step label appears', (await progress.first().getAttribute('aria-valuenow')) !== null);
  await shot('progress');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await dialog.getByText('Export cancelled.').first().waitFor({ state: 'attached', timeout: 60_000 });
  const status = (await dialog.locator('[role="status"][aria-live]').allInnerTexts()).join(' ');
  check('cancelling reports "Export cancelled." in the live region', /Export cancelled\./.test(status), status);
  await shot('after-cancel');

  // Filed look: the collection presentation copy and sheet count.
  await page.goto(`http://localhost:5173/lab.html?view=export-studio&garment=kurta&open=files&filed=1&theme=${theme}`, { waitUntil: 'networkidle', timeout: 45_000 });
  await dialog.waitFor({ timeout: 20_000 });
  await page.waitForTimeout(2000);
  await choose(dialog.getByRole('radio', { name: /Collection presentation/ }));
  await page.waitForTimeout(6000);
  check('a filed look exports the collection sheets', (await dialog.getByRole('button', { name: /^Export 4 sheets$/ }).count()) === 1);
  await page.evaluate(() => {
    const aside = document.querySelector('[role="dialog"] [role="group"]');
    if (aside) aside.scrollTop = aside.scrollHeight;
  });
  await page.waitForTimeout(400);
  await shot('presentation-filed');
} catch (error) {
  failures.push(`script: ${error.message}`);
  console.log(`FAIL  script — ${error.message}`);
} finally {
  await browser.close();
}
console.log(logs.length ? logs.join('\n') : 'no console errors');
if (failures.length || logs.length) process.exitCode = 1;
