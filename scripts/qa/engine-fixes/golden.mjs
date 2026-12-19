#!/usr/bin/env node
/**
 * engine-fixes QA: before/after pixel parity of every export path.
 *
 * `--mode=save` runs a fixed list of exports (canvas, garment, tile, border, motif targets at 1×–4×,
 * a presentation and keepsakes) in a fresh lab page and writes each file plus a manifest of byte
 * hashes to --dir. `--mode=check` runs the same list and compares: identical bytes pass; otherwise
 * both PNGs are decoded in the page and the max channel difference and changed-pixel count are reported.
 *
 *   node scripts/qa/engine-fixes/golden.mjs --mode=save  --dir=<dir> [--only=case,case] [--skip=case]
 *   node scripts/qa/engine-fixes/golden.mjs --mode=check --dir=<dir> [--only=…]
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const mode = arg('mode', 'check');
const dir = arg('dir', '');
const only = arg('only', '').split(',').filter(Boolean);
const skip = arg('skip', '').split(',').filter(Boolean);
if (!dir) {
  console.error('--dir is required');
  process.exit(2);
}
mkdirSync(dir, { recursive: true });

const GARMENTS = ['kurta', 'shirt', 'blazer', 'blouse', 'dupatta', 'jacket', 'jumpsuit', 'lehenga', 'maxi-dress', 'saree'];
const CASES = [
  ...GARMENTS.map((g) => ({ id: `canvas-${g}-front-1x`, kind: 'image', garment: g, request: { target: 'canvas', viewId: 'front', scale: 1 } })),
  ...['kurta', 'saree', 'lehenga'].map((g) => ({ id: `canvas-${g}-back-1x`, kind: 'image', garment: g, motifView: 'back', request: { target: 'canvas', viewId: 'back', scale: 1 } })),
  { id: 'canvas-blazer-front-1x-transparent', kind: 'image', garment: 'blazer', request: { target: 'canvas', viewId: 'front', scale: 1, transparent: true } },
  { id: 'canvas-kurta-both-2x', kind: 'image', garment: 'kurta', request: { target: 'canvas', viewId: 'both', scale: 2 } },
  { id: 'garment-shirt-front-2x', kind: 'image', garment: 'shirt', request: { target: 'garment', viewId: 'front', scale: 2 } },
  { id: 'canvas-lehenga-front-3x', kind: 'image', garment: 'lehenga', request: { target: 'canvas', viewId: 'front', scale: 3 } },
  { id: 'canvas-saree-front-4x', kind: 'image', garment: 'saree', request: { target: 'canvas', viewId: 'front', scale: 4 } },
  { id: 'tile-kurta', kind: 'image', garment: 'kurta', request: { target: 'pattern-tile', tilePixels: 1024 }, tile: true },
  { id: 'border-kurta-2x', kind: 'image', garment: 'kurta', request: { target: 'border', scale: 2, borderLength: 1600 }, border: true },
  { id: 'motif-kurta-2x', kind: 'image', garment: 'kurta', request: { target: 'motif', scale: 2 }, motif: true },
  { id: 'presentation-1x', kind: 'presentation', looks: ['kurta', 'shirt'], scale: 1 },
  { id: 'keepsake-postcard-plate-digital', kind: 'keepsake', format: 'postcard', template: 'plate', tier: 'digital' },
  { id: 'keepsake-social-pair-digital', kind: 'keepsake', format: 'social-card', template: 'pair', tier: 'digital' },
  { id: 'keepsake-postcard-heirloom-print', kind: 'keepsake', format: 'postcard', template: 'heirloom', tier: 'print' },
].filter((c) => (only.length === 0 || only.includes(c.id)) && !skip.includes(c.id));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') pageErrors.push(`[console.error] ${m.text()}`);
});
await page.goto(`${BASE}/lab.html?view=engine-render-compare&noop=1`, { waitUntil: 'networkidle', timeout: 180000 });

const manifestPath = join(dir, 'manifest.json');
const manifest = mode === 'check' && existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
let failures = 0;

for (const c of CASES) {
  const started = Date.now();
  const files = await page.evaluate(async (spec) => {
    const [{ getGarment }, kit, exp, keepsake, motif, model, lookbook] = await Promise.all([
      import('/src/assets/garments/index.js'),
      import('/src/dev/views/engine-render-kit.js'),
      import('/src/engine/export/index.js'),
      import('/src/engine/keepsake/index.js'),
      import('/src/engine/motif/index.js'),
      import('/src/model/index.js'),
      import('/src/assets/lookbook/index.js'),
    ]);
    const toB64 = async (blob) => {
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const resolvers = motif.createResolvers({ getAsset: () => null });
    const out = [];
    if (spec.kind === 'image') {
      const garment = getGarment(spec.garment);
      const viewId = spec.motifView ?? 'front';
      const project = { ...kit.withSampleMotifs(kit.labProject(garment), garment, viewId), id: 'prj_golden01' };
      const request = { ...spec.request, project, garment };
      if (spec.tile) {
        for (const region of garment.views.front.regions) {
          const index = (project.regions[region.id]?.prints ?? []).findIndex((l) => l.source);
          if (index >= 0) {
            request.regionId = region.id;
            request.layerIndex = index;
            break;
          }
        }
      }
      if (spec.border) request.slotId = Object.keys(project.borders).find((id) => project.borders[id].layers?.length) ?? Object.keys(project.borders)[0];
      if (spec.motif) request.instanceId = project.motifs.front[0].id;
      const result = await exp.exportImage(request, { resolvers });
      out.push({ name: `${spec.id}.png`, width: result.width, height: result.height, data: await toB64(result.blob) });
    } else if (spec.kind === 'presentation') {
      const looks = spec.looks.map((id) => {
        const garment = getGarment(id);
        return { project: { ...kit.labProject(garment), name: `Look ${id}` }, garment, meta: { title: `Look ${id}`, description: 'Golden parity look.', season: 'festive' } };
      });
      const results = await exp.exportPresentation({ collection: { name: 'Golden', subtitle: 'Parity' }, looks, scale: spec.scale, resolvers });
      for (const [i, r] of results.entries()) out.push({ name: `${spec.id}-${i}.png`, width: r.width, height: r.height, data: await toB64(r.blob) });
    } else {
      // Keepsake grounds are seeded from the project id: pin it so runs are comparable.
      const project = { ...model.createProjectFromSampleLook(lookbook.getSampleLook('01')), id: 'prj_golden01' };
      const result = await keepsake.exportKeepsake(
        { format: spec.format, template: spec.template, project, tier: spec.tier, text: { line: 'Designed by Golden' } },
        { resolvers: motif.createResolvers() },
      );
      out.push({ name: `${spec.id}.png`, width: result.width, height: result.height, data: await toB64(result.blob) });
    }
    return out;
  }, c).catch((error) => ({ error: String(error?.message ?? error) }));
  const ms = Date.now() - started;
  if (files.error) {
    failures += 1;
    console.log(`ERROR ${c.id.padEnd(36)} ${String(ms).padStart(6)} ms  ${files.error}`);
    continue;
  }
  for (const f of files) {
    const bytes = Buffer.from(f.data, 'base64');
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    if (mode === 'save') {
      writeFileSync(join(dir, f.name), bytes);
      manifest[f.name] = { hash, width: f.width, height: f.height };
      console.log(`saved ${f.name.padEnd(40)} ${String(ms).padStart(6)} ms  ${f.width}x${f.height}  ${hash}`);
      continue;
    }
    const golden = manifest[f.name];
    if (!golden) {
      console.log(`NEW   ${f.name.padEnd(40)} no golden`);
      continue;
    }
    if (golden.hash === hash) {
      console.log(`same  ${f.name.padEnd(40)} ${String(ms).padStart(6)} ms  ${f.width}x${f.height}  bytes identical`);
      continue;
    }
    const goldenData = readFileSync(join(dir, f.name)).toString('base64');
    const diff = await page.evaluate(async ({ a, b }) => {
      const load = async (b64) => {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(bitmap, 0, 0);
        return { w: bitmap.width, h: bitmap.height, data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data };
      };
      const [x, y] = await Promise.all([load(a), load(b)]);
      if (x.w !== y.w || x.h !== y.h) return { size: `${x.w}x${x.h} vs ${y.w}x${y.h}` };
      let max = 0;
      let changed = 0;
      for (let i = 0; i < x.data.length; i += 4) {
        const d = Math.max(Math.abs(x.data[i] - y.data[i]), Math.abs(x.data[i + 1] - y.data[i + 1]), Math.abs(x.data[i + 2] - y.data[i + 2]), Math.abs(x.data[i + 3] - y.data[i + 3]));
        if (d > 0) changed += 1;
        if (d > max) max = d;
      }
      return { max, changed, total: x.w * x.h };
    }, { a: goldenData, b: f.data });
    const pixelSame = diff.max === 0 && !diff.size;
    if (!pixelSame) failures += 1;
    if (!pixelSame) writeFileSync(join(dir, `after-${f.name}`), bytes);
    console.log(
      `${pixelSame ? 'same ' : 'DIFF '} ${f.name.padEnd(40)} ${String(ms).padStart(6)} ms  ${diff.size ?? `max ${diff.max}, ${diff.changed}/${diff.total} px differ`}`,
    );
  }
}
if (mode === 'save') writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
if (pageErrors.length) console.log(`page errors:\n${[...new Set(pageErrors)].join('\n')}`);
console.log(mode === 'save' ? `saved ${Object.keys(manifest).length} files to ${dir}` : `${failures} case(s) differ or failed`);
await browser.close();
process.exitCode = failures > 0 ? 1 : 0;
