#!/usr/bin/env node
/**
 * Library QA: apply print presets to garment regions with the real model (applyPrintPreset) and
 * render the view with the real compositor (engine/garment renderGarment), in the dev server's
 * browser context. Shows how a preset reads on cloth: scale, banding, registration.
 *
 *   node scripts/qa/fix-library/garment-preset.mjs <outDir> <name>=<garment>:<view>:<region>=<presetId>[,<region>=<presetId>...] ...
 *        [--base=http://localhost:5173] [--scale=0.6]
 *
 * Example: maxi10=maxi-dress:front:skirt=archive-10,bodice=archive-10
 * Writes <outDir>/<name>.png per job and prints console errors from the page.
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [outDir, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = flag('base', 'http://localhost:5173');
const scale = Number(flag('scale', 0.6));
const jobs = rest
  .filter((a) => !a.startsWith('--'))
  .map((spec) => {
    const match = /^([\w-]+)=([\w-]+):([\w-]+):(.+)$/.exec(spec);
    if (!match) throw new Error(`Bad job "${spec}", expected name=garment:view:region=preset[,region=preset]`);
    const [, name, garmentId, viewId, list] = match;
    const assignments = list.split(',').map((pair) => pair.split('='));
    if (assignments.some((a) => a.length !== 2 || !a[0] || !a[1])) throw new Error(`Bad assignments in "${spec}"`);
    return { name, garmentId, viewId, assignments };
  });
if (!outDir || jobs.length === 0 || !(scale > 0)) {
  console.error('usage: node scripts/qa/fix-library/garment-preset.mjs <outDir> name=garment:view:region=preset ... [--scale=0.6]');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const logs = [];
  page.on('console', (m) => m.type() === 'error' && logs.push(`[console.error] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  // Any page on the dev server origin, so module URLs resolve through Vite.
  await page.goto(`${base}/lab.html`, { waitUntil: 'networkidle', timeout: 60000 });
  for (const job of jobs) {
    logs.length = 0;
    const result = await page.evaluate(
      async ({ garmentId, viewId, assignments, scale }) => {
        const model = await import('/src/model/index.js');
        const { getGarment } = await import('/src/assets/garments/index.js');
        const { createResolvers } = await import('/src/engine/motif/index.js');
        const { prepareGarmentAssets, renderGarment } = await import('/src/engine/garment/index.js');
        const { ARTBOARD } = await import('/src/constants/index.js');
        const garment = getGarment(garmentId);
        if (!garment) return { error: `unknown garment ${garmentId}` };
        let project = model.createProject({ garmentId });
        for (const [regionId, presetId] of assignments) {
          const next = model.applyPrintPreset(project, regionId, presetId);
          if (next === project) return { error: `preset ${presetId} did not apply to ${regionId}` };
          project = next;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(ARTBOARD.width * scale);
        canvas.height = Math.round(ARTBOARD.height * scale);
        const ctx = canvas.getContext('2d');
        const resolvers = createResolvers({ getAsset: () => null });
        const assets = await prepareGarmentAssets(project, garment, viewId, { scale, resolvers });
        renderGarment(ctx, { project, garment, viewId, scale, assets });
        return { png: canvas.toDataURL('image/png') };
      },
      { garmentId: job.garmentId, viewId: job.viewId, assignments: job.assignments, scale },
    );
    if (result.error) {
      console.log(`${job.name}: FAILED ${result.error}`);
      process.exitCode = 1;
      continue;
    }
    const out = resolve(outDir, `${job.name}.png`);
    writeFileSync(out, Buffer.from(result.png.split(',')[1], 'base64'));
    console.log(`${job.name}: saved ${out}${logs.length ? `\n  ${logs.join('\n  ')}` : ' (no console errors)'}`);
  }
} finally {
  await browser.close();
}
