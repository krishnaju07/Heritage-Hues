#!/usr/bin/env node
/**
 * engine-render QA: renderGarment timings at 1000 × 1250 px for every garment and view.
 * cold = first render (fold fields, occlusion, overlays and texture built); rebuild = after a realism
 * change (overlays rebuilt, images and fields cached); edit = one printed region re-dyed (that piece
 * re-displaced); warm = every cache hot.
 *
 *   node scripts/qa/engine-render/perf.mjs [--budget=120] [--runs=2]
 */
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const budget = Number(arg('budget', '120'));
const runs = Number(arg('runs', '2'));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
let worst = { first: 0, rebuild: 0, edit: 0, warm: 0 };
for (let run = 1; run <= runs; run += 1) {
  await page.goto(`${BASE}/lab.html?view=engine-render-garments&scale=0.8333&tile=240`, { waitUntil: 'networkidle', timeout: 180000 });
  await page.waitForFunction(() => {
    const figures = [...document.querySelectorAll('figure[data-garment]')];
    return figures.length > 0 && figures.every((f) => f.dataset.status !== 'rendering');
  }, null, { timeout: 180000 });
  const rows = await page.$$eval('figure[data-garment]', (figures) =>
    figures.map((f) => {
      const t = f.querySelector('[data-warm]');
      return {
        id: `${f.dataset.garment}:${f.dataset.view}`,
        status: f.dataset.status,
        first: Number(t?.dataset.first),
        rebuild: Number(t?.dataset.rebuild),
        edit: Number(t?.dataset.edit),
        warm: Number(t?.dataset.warm),
      };
    }),
  );
  console.log(`run ${run}`);
  for (const r of rows) {
    const cell = (v) => v.toFixed(1).padStart(6);
    console.log(`  ${r.id.padEnd(20)} cold ${cell(r.first)}  rebuild ${cell(r.rebuild)}  edit ${cell(r.edit)}  warm ${cell(r.warm)} ms  ${r.status}`);
    for (const key of ['first', 'rebuild', 'edit', 'warm']) worst[key] = Math.max(worst[key], r[key] || 0);
  }
}
console.log(
  `worst: cold ${worst.first.toFixed(1)} · rebuild ${worst.rebuild.toFixed(1)} · edit ${worst.edit.toFixed(1)} · warm ${worst.warm.toFixed(1)} ms (budget ${budget} ms for warm, rebuild and edit)`,
);
await browser.close();
process.exitCode = worst.warm <= budget && worst.rebuild <= budget && worst.edit <= budget ? 0 : 1;
