// Inspector QA: print the inspector's box and the boxes of a few labelled controls.
//   node scripts/qa/inspector/rects.mjs "<lab url>" [viewportWidth]
import { chromium } from 'playwright';
const url = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(process.argv[3] ?? 800), height: 1200 } });
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.getByRole('tab', { name: 'Properties' }).waitFor({ timeout: 60000 });
await page.waitForTimeout(2500);
const out = await page.evaluate(() => {
  const box = (el) => {
    const b = el?.getBoundingClientRect();
    return b ? `${b.left.toFixed(1)}..${b.right.toFixed(1)}` : 'missing';
  };
  const aside = document.querySelector('aside[aria-label="Inspector"]');
  const panel = aside.querySelector('[role="tabpanel"]');
  return {
    aside: box(aside),
    panel: `${box(panel)} scrollLeft=${panel.scrollLeft} scrollW=${panel.scrollWidth} clientW=${panel.clientWidth}`,
    header: box(aside.querySelector('header')),
    firstSection: box(aside.querySelector('section')),
    sliderInput: box(aside.querySelector('input[aria-label="Opacity value"]')),
    docOverflow: document.documentElement.scrollWidth - window.innerWidth,
  };
});
console.log(JSON.stringify(out, null, 2));
await browser.close();
