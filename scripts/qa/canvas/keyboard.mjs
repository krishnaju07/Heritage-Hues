#!/usr/bin/env node
/**
 * Keyboard-only pass over the canvas playground: Tab to the canvas, nudge,
 * open the context menu with Shift+F10, Tab into the toolbar and use it.
 *   node scripts/qa/canvas/keyboard.mjs <outDir> [--reduced-motion]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: rest.includes('--reduced-motion') ? 'reduce' : 'no-preference' });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:5173/lab.html?view=canvas-playground&motifs=4&garment=saree', { waitUntil: 'load', timeout: 60000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas');
await page.waitForTimeout(3000);
const shot = (n) => page.screenshot({ path: `${outDir}/${n}.png` });
const describe = () => page.evaluate(() => document.querySelector('[aria-live="polite"][aria-atomic="true"]')?.textContent ?? '');
const active = () => page.evaluate(() => {
  const el = document.activeElement;
  return `${el?.tagName.toLowerCase()}${el?.getAttribute('aria-label') ? ` "${el.getAttribute('aria-label')}"` : ''}`;
});

await page.focus('[aria-roledescription="design canvas"]');
await shot('k1-canvas-focus');
console.log('focus:', await active());
console.log('status:', await describe());
// select first motif through the store (the library / layers list do this for keyboard users)
await page.evaluate(() => {
  const { useProjectStore, useEditorStore } = window.__canvasLab;
  const first = useProjectStore.getState().project.motifs.front[0];
  useEditorStore.getState().select({ type: 'motifs', ids: [first.id] });
});
await page.waitForTimeout(300);
console.log('status after select:', await describe());
const x0 = await page.evaluate(() => window.__canvasLab.useProjectStore.getState().project.motifs.front[0].x);
await page.keyboard.press('ArrowLeft');
await page.keyboard.press('Shift+ArrowLeft');
const x1 = await page.evaluate(() => window.__canvasLab.useProjectStore.getState().project.motifs.front[0].x);
console.log(`nudge left 1 + 10: ${x0} → ${x1} (${x1 - x0})`);
await page.keyboard.press('Shift+F10');
await page.waitForTimeout(400);
await shot('k2-menu-keyboard');
console.log('menu focus:', await active());
await page.keyboard.press('ArrowDown');
await page.keyboard.press('ArrowDown');
console.log('menu item focus:', await active(), await page.evaluate(() => document.activeElement?.textContent));
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
console.log('after Escape focus:', await active());
await page.keyboard.press('Tab');
await page.waitForTimeout(200);
console.log('tab → ', await active());
await page.keyboard.press('Shift+Tab');
await page.waitForTimeout(200);
console.log('shift+tab →', await active(), await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth));
await shot('k4-canvas-focus-ring');
await page.keyboard.press('Tab');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(300);
console.log('arrow in toolbar → ', await active());
await shot('k3-toolbar-focus');
await page.keyboard.press('End');
console.log('End → ', await active());
await page.keyboard.press('Home');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
console.log('tool after Enter on hand:', await page.evaluate(() => window.__canvasLab.useEditorStore.getState().tool));
console.log(errors.length ? `errors:\n${errors.join('\n')}` : 'no console errors');
await browser.close();
