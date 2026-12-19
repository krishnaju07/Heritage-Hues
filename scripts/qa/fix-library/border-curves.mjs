#!/usr/bin/env node
/**
 * Library QA: every border preset on a curved hem and a round neckline, rendered by the real
 * border engine (lab view engine-print-borders), composed into one contact image per preset:
 * the full neckline row, then the S-curve hem at its three widths.
 *
 *   node scripts/qa/fix-library/border-curves.mjs <outDir> [presetId ...] [--base=http://localhost:5173]
 *        [--dpr=2] [--wait=2500]
 *
 * With no preset ids, every preset in the lab's preset menu is captured. Console errors from the
 * page are printed per preset; Vite overlays from other modules are removed before capture.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/fix-library/border-curves.mjs <outDir> [presetId ...] [--base=] [--dpr=] [--wait=]');
  process.exit(2);
}
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = flag('base', 'http://localhost:5173');
const dpr = Number(flag('dpr', 2));
const wait = Number(flag('wait', 2500));
let ids = rest.filter((a) => !a.startsWith('--'));
mkdirSync(outDir, { recursive: true });

const labUrl = (id) => `${base}/lab.html?view=engine-print-borders${id ? `&preset=${encodeURIComponent(id)}` : ''}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: dpr });

/** Load the lab for one preset and return both scene canvases as data URLs. */
async function grab(page, id) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      await page.goto(labUrl(id), { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForSelector('[data-testid="timings"] dt', { timeout: 120000 });
      await page.waitForTimeout(wait);
      await page.evaluate(() => document.querySelectorAll('vite-error-overlay').forEach((el) => el.remove()));
      return await page.evaluate(() => {
        const pick = (label) => document.querySelector(`canvas[aria-label="${label}"]`)?.toDataURL('image/png') ?? null;
        return {
          hem: pick('Border along an S-curve hem at three widths'),
          neck: pick('Border around a round neckline at three widths'),
          selected: document.querySelector('select')?.value ?? null,
        };
      });
    } catch (error) {
      if (attempt === 4 || !/context was destroyed|navigation|Timeout/i.test(error.message)) throw error;
    }
  }
  return null;
}

try {
  const page = await context.newPage();
  const logs = [];
  page.on('console', (m) => {
    if (m.type() === 'error') logs.push(`[console.error] ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  if (ids.length === 0) {
    await page.goto(labUrl(''), { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForSelector('select option', { state: 'attached', timeout: 60000 });
    await page.waitForTimeout(1500);
    ids = await page.evaluate(() => [...document.querySelectorAll('select option')].map((o) => o.value));
  }
  const sheet = await context.newPage();
  for (const id of ids) {
    logs.length = 0;
    const shots = await grab(page, id);
    if (!shots?.hem || !shots?.neck || shots.selected !== id) {
      console.log(`${id}: FAILED (selected ${shots?.selected ?? 'none'})`);
      continue;
    }
    await sheet.setViewportSize({ width: 1080, height: 1200 });
    await sheet.setContent(
      `<body style="margin:0;padding:16px 20px;background:#e4dccd;font:14px system-ui">
        <div style="margin-bottom:8px">${id}</div>
        <img src="${shots.neck}" style="width:1040px;display:block;background:#fff">
        <img src="${shots.hem}" style="width:1040px;display:block;margin-top:12px;background:#fff">
      </body>`,
    );
    await sheet.waitForFunction(() => [...document.images].every((img) => img.complete));
    const out = resolve(outDir, `${id}.png`);
    await sheet.screenshot({ path: out, fullPage: true });
    console.log(`${id}: saved ${out}${logs.length ? `\n  ${logs.join('\n  ')}` : ' (no console errors)'}`);
  }
} finally {
  await browser.close();
}
