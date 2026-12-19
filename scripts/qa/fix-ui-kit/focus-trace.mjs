#!/usr/bin/env node
/**
 * Debug probe: trace every focus() call and focus change while a menu opens
 * from the keyboard, with or without reduced motion.
 *   node scripts/qa/fix-ui-kit/focus-trace.mjs [--reduced]
 */
import { chromium } from 'playwright';

const reduced = process.argv.includes('--reduced');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
await context.addInitScript(() => {
  window.__trace = [];
  const original = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function focus(...args) {
    window.__trace.push(`focus() on ${this.getAttribute('role') ?? this.tagName} "${(this.textContent ?? '').slice(0, 20)}" vis=${getComputedStyle(this).visibility}\n${new Error().stack.split('\n').slice(2, 7).join('\n')}`);
    const result = original.apply(this, args);
    window.__trace.push(`  -> active: ${document.activeElement?.getAttribute('role') ?? document.activeElement?.tagName}`);
    return result;
  };
});
const page = await context.newPage();
await page.goto('http://localhost:5173/lab.html?view=ui-kit-overlays', { waitUntil: 'load', timeout: 90000 });
await page.waitForSelector('#open-menu', { timeout: 90000 });
await page.waitForTimeout(1500);
await page.focus('#open-menu');
await page.evaluate(() => { window.__trace.length = 0; });
await page.keyboard.press('Enter');
await page.waitForTimeout(800);
console.log((await page.evaluate(() => window.__trace)).join('\n'));
console.log('final active:', await page.evaluate(() => `${document.activeElement?.getAttribute('role') ?? document.activeElement?.tagName} ${document.activeElement?.textContent?.slice(0, 30)}`));
await browser.close();
