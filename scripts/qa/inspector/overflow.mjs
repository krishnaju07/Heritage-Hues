// Inspector QA: list elements that overflow the inspector panel horizontally.
//   node scripts/qa/inspector/overflow.mjs "<lab url>" [viewportWidth]
import { chromium } from 'playwright';
const url = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(process.argv[3] ?? 800), height: 1200 } });
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.getByRole('tab', { name: 'Properties' }).waitFor({ timeout: 60000 });
await page.waitForTimeout(2500);
const out = await page.evaluate(() => {
  const panel = document.querySelector('[role="tabpanel"]');
  const aside = panel.closest('aside');
  const r = aside.getBoundingClientRect();
  const offenders = [...panel.querySelectorAll('*')]
    .map((el) => ({ el, b: el.getBoundingClientRect() }))
    .filter(({ el, b }) => b.right > r.right + 0.5 && b.width > 0 && !String(el.className).includes("linear-gradient"))
    .slice(0, 8)
    .map(({ el, b }) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 80)} right=${b.right.toFixed(1)} w=${b.width.toFixed(1)}`);
  return { aside: `${r.left}-${r.right} (${r.width})`, panelScroll: panel.scrollWidth, panelClient: panel.clientWidth, offenders };
});
console.log(JSON.stringify(out, null, 2));
await browser.close();
