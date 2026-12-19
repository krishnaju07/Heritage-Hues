import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(m.type() + ' ' + m.text()));
page.on('pageerror', (e) => logs.push('pageerror ' + e.message));
await page.goto(process.argv[2], { waitUntil: 'load', timeout: 180000 });
await page.waitForTimeout(20000);
await page.screenshot({ path: process.argv[3] });
console.log(await page.evaluate(() => document.body.innerText.slice(0, 600)));
console.log(await page.evaluate(() => {
  const lab = window.__inspectorLab;
  if (!lab) return 'no __inspectorLab';
  const s = lab.useProjectStore.getState();
  return JSON.stringify({ status: s.status, hasProject: Boolean(s.project), error: String(s.error ?? '') });
}));
console.log(logs.slice(0, 8).join('\n'));
await browser.close();
