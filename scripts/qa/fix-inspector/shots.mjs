#!/usr/bin/env node
/**
 * Inspector integration screenshots (light and dark) of the states changed in
 * the integration pass: wearer-side hints, print-layer rename, section eyebrows.
 * Waits on the lab's own readiness instead of network idle (the dev server is busy).
 *
 *   node scripts/qa/fix-inspector/shots.mjs <outDir> [baseUrl]
 */
import { chromium } from 'playwright';

const [outDir, base = 'http://localhost:5173'] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: shots.mjs <outDir> [baseUrl]');
  process.exit(2);
}

const errors = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function open(page, query) {
  await page.goto(`${base}/lab.html?view=inspector-playground&${query}`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => window.__inspectorLab?.useProjectStore.getState().project, null, { timeout: 300000 });
  await page.getByRole('tab', { name: 'Properties' }).waitFor({ timeout: 300000 });
  await page.waitForTimeout(1500);
}

const inspector = (page) => page.locator('aside[aria-label="Inspector"]');

async function shoot(theme) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${theme}] ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`[${theme}] ${e.message}`));
  const t = theme === 'dark' ? '&theme=dark' : '';

  // A sided piece in the front view, with two prints, one of them renamed.
  await open(page, `garment=kurta&select=region:left-sleeve${t}`);
  await page.getByRole('button', { name: 'Add print' }).first().click();
  await page.getByRole('button', { name: 'Add print' }).first().click();
  const row = page.locator('ul[aria-label^="Print layers"] > li:first-child button').first();
  await row.dblclick();
  const field = page.getByRole('textbox', { name: 'Print layer name' });
  await field.fill('Sleeve vines');
  await inspector(page).screenshot({ path: `${outDir}/${theme}-01-renaming.png` });
  await field.press('Enter');
  await page.waitForTimeout(400);
  await inspector(page).screenshot({ path: `${outDir}/${theme}-02-renamed.png` });

  // Collapsed section: eyebrow in accent-text, summary value in ink.
  // The collapsed header's name includes its summary ("Prints 2 of 4").
  const printsToggle = page.getByRole('button', { name: /^Prints/ });
  await printsToggle.click();
  await page.waitForTimeout(300);
  await inspector(page).screenshot({ path: `${outDir}/${theme}-03-collapsed.png` });
  await printsToggle.click();

  // Layers tab, front view: piece rows with the hints.
  await page.getByRole('tab', { name: 'Layers' }).click();
  await page.waitForTimeout(500);
  await inspector(page).screenshot({ path: `${outDir}/${theme}-04-layers-front.png` });

  // Jacket front panels.
  await open(page, `garment=jacket&select=region:front-right${t}`);
  await inspector(page).screenshot({ path: `${outDir}/${theme}-05-jacket-front-right.png` });

  // Back view: the label speaks for itself, no hint.
  // The lab routes on ?view=, so switch to the back through the editor store.
  await open(page, `garment=kurta&select=region:left-sleeve${t}`);
  await page.evaluate(() => window.__inspectorLab.useEditorStore.getState().setView('back'));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${outDir}/${theme}-06-back-view-page.png` });
  await page.close();
}

/** Phone: the lab shows the Inspector in a bottom Sheet; rename a print there (touch). */
async function shootPhone() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`[phone] ${e.message}`));
  await page.goto(`${base}/lab.html?view=inspector-playground&garment=kurta&select=region:right-sleeve`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => window.__inspectorLab?.useProjectStore.getState().project, null, { timeout: 300000 });
  await page.getByRole('button', { name: 'Inspector', exact: true }).tap();
  await page.getByRole('tab', { name: 'Properties' }).waitFor({ timeout: 300000 });
  await page.getByRole('button', { name: 'Add print' }).first().tap();
  await page.getByRole('button', { name: /options$/ }).first().tap();
  await page.getByRole('menuitem', { name: 'Rename' }).tap();
  await page.getByRole('textbox', { name: 'Print layer name' }).fill('Cuff stars');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/phone-01-renaming.png` });
  await page.getByRole('textbox', { name: 'Print layer name' }).press('Enter');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/phone-02-renamed.png` });
  await context.close();
}

try {
  await shoot('light');
  await shoot('dark');
  await shootPhone();
} finally {
  await browser.close();
}
console.log(errors.length ? `console errors:\n${errors.join('\n')}` : 'no console errors');
process.exitCode = errors.length ? 1 : 0;
