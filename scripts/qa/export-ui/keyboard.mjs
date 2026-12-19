#!/usr/bin/env node
/**
 * Export Studio keyboard-only check: opens the dialog from a button with the keyboard,
 * records the Tab order, changes format with arrow keys, switches tabs with arrows,
 * downloads with Enter, and closes with Escape (focus must return to the opener).
 *
 *   node scripts/qa/export-ui/keyboard.mjs [<screenshotDir>]
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const outDir = resolve(process.argv[2] ?? join(tmpdir(), 'export-ui-keyboard'));
mkdirSync(outDir, { recursive: true });
const failures = [];
const logs = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(label);
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
page.on('console', (m) => m.type() === 'error' && logs.push(`[console.error] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

/** Short description of the focused element: role + accessible name. */
const focused = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'body';
    const role = el.getAttribute('role') ?? (el.tagName === 'INPUT' ? `input:${el.type}` : el.tagName.toLowerCase());
    const label = el.getAttribute('aria-label') ?? el.closest('label')?.textContent ?? el.textContent ?? el.getAttribute('placeholder') ?? '';
    const ring = getComputedStyle(el).outlineStyle !== 'none' || Boolean(el.closest('label') && getComputedStyle(el.closest('label')).outlineStyle !== 'none');
    return `${role} "${label.trim().replace(/\s+/g, ' ').slice(0, 40)}"${ring ? ' [ring]' : ''}`;
  });

try {
  await page.goto('http://localhost:5173/lab.html?view=export-studio&garment=kurta', { waitUntil: 'networkidle', timeout: 45_000 });
  await page.getByRole('button', { name: 'Keepsakes' }).waitFor();
  await page.waitForFunction(() => !document.querySelector('button[disabled]'), null, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Keepsakes' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await page.waitForTimeout(1500);

  const order = [await focused()];
  for (let i = 0; i < 14; i += 1) {
    await page.keyboard.press('Tab');
    order.push(await focused());
  }
  console.log('Tab order:\n  ' + order.join('\n  '));
  check('focus starts inside the dialog', !order[0].startsWith('body'), order[0]);
  check('every Tab stop shows a focus ring', order.every((entry) => entry.includes('[ring]')), order.filter((e) => !e.includes('[ring]')).join(', ') || 'all');
  check('Tab reaches the format cards', order.some((entry) => entry.startsWith('input:radio') && entry.includes('Bookmark')));
  check('Tab reaches the download button', order.some((entry) => entry.includes('Download PNG')));

  // Arrow keys move through the format radios.
  await dialog.getByRole('radio', { name: /Bookmark/ }).focus();
  await page.keyboard.press('ArrowRight');
  const afterArrow = await focused();
  const postcardChecked = await dialog.getByRole('radio', { name: /Postcard/ }).isChecked();
  check('ArrowRight selects the next format', postcardChecked, afterArrow);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(outDir, 'keyboard-format.png') });

  // Download with Enter on the primary button.
  await dialog.getByRole('button', { name: 'Download PNG' }).focus();
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.keyboard.press('Enter')]);
  check('Enter on Download PNG downloads the postcard', /postcard/.test(file.suggestedFilename()), file.suggestedFilename());

  // Arrow keys on the tab list switch to Design files.
  await dialog.getByRole('tab', { name: 'Keepsakes' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(800);
  const filesSelected = await dialog.getByRole('tab', { name: 'Design files' }).getAttribute('aria-selected');
  check('ArrowRight on the tab list opens Design files', filesSelected === 'true');
  await page.keyboard.press('Tab');
  const firstInFiles = await focused();
  check('Tab from the tab list enters the Design files panel', !firstInFiles.includes('"Keepsakes"'), firstInFiles);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(outDir, 'keyboard-files.png') });

  // Escape closes and returns focus to the opener.
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached', timeout: 5000 });
  const back = await focused();
  check('Escape closes the dialog and focus returns to the opener', back.includes('Keepsakes'), back);
} catch (error) {
  failures.push(`script: ${error.message}`);
  console.log(`FAIL  script — ${error.message}`);
} finally {
  await browser.close();
}
console.log(logs.length ? logs.join('\n') : 'no console errors');
if (failures.length || logs.length) process.exitCode = 1;
