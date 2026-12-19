#!/usr/bin/env node
// Probe: does a keyboard-opened menu take focus (toolbar Menu and canvas ContextMenu), with and without reduced motion?
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const reduced of [false, true]) {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' })).newPage();
  await page.goto('http://localhost:5173/lab.html?view=canvas-playground&motifs=2&garment=kurta', { waitUntil: 'load', timeout: 60000 });
  await page.waitForSelector('[aria-roledescription="design canvas"] canvas');
  await page.waitForTimeout(2500);
  const active = () => page.evaluate(() => `${document.activeElement?.getAttribute('role') ?? document.activeElement?.tagName} ${document.activeElement?.textContent?.slice(0, 30) ?? ''}`);
  await page.focus('button[aria-label^="Zoom "][aria-haspopup="menu"]');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  console.log(`reduced=${reduced} toolbar menu →`, await active());
  await page.keyboard.press('Escape');
  await page.focus('[aria-roledescription="design canvas"]');
  await page.keyboard.press('Shift+F10');
  await page.waitForTimeout(500);
  console.log(`reduced=${reduced} canvas menu →`, await active());
  await page.close();
}
await browser.close();
