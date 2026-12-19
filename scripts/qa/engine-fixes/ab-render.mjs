#!/usr/bin/env node
/**
 * engine-fixes QA: old vs new compositor on the very same assets, in one page.
 *
 * The pre-change compositor lives in scripts/qa/engine-fixes/baseline/ (a verbatim copy of the files
 * engine-fixes rewrote, wired to the shared unchanged modules). For each case it renders the view with
 *   A  baseline renderGarment            (before)
 *   B  new renderGarment (synchronous)
 *   C  new renderGarmentAsync (cooperative, yielding)
 *   D  new exportImage canvas target, decoded from its PNG (with --export, 1 view cases only)
 * and reports the max channel difference and changed pixels of B, C (and D) against A.
 *
 * --cpu rasterises every canvas on the CPU: GPU canvases (SwiftShader in headless Chrome) are
 * accelerated or not depending on memory pressure, which shifts anti-aliasing by a level or two
 * between otherwise identical draws, so only CPU runs compare two code paths exactly.
 *
 *   node scripts/qa/engine-fixes/ab-render.mjs [--set=quick|full|large] [--export] [--cpu]
 */
import { chromium } from 'playwright';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const set = arg('set', 'full');
const withExport = process.argv.includes('--export');
const cpu = process.argv.includes('--cpu');
/** --self also renders the baseline twice: the noise floor of the browser itself. */
const self = process.argv.includes('--self');
const only = arg('only', '').split(',').filter(Boolean);
/** --dump=<dir> writes the before (A) and new (B) renders of every case as PNGs. */
const dump = arg('dump', '');
/** --new-first renders the new compositor before the baseline (separates code from cache-order effects). */
const newFirst = process.argv.includes('--new-first');
/** --project=<json> is merged into every case's project (bisecting). */
const projectPatch = arg('project', '') ? JSON.parse(arg('project', '')) : null;

const ALL = ['kurta', 'shirt', 'blazer', 'blouse', 'dupatta', 'jacket', 'jumpsuit', 'lehenga', 'maxi-dress', 'saree'];
const cases = [];
for (const g of ALL) cases.push({ garment: g, view: 'front', scale: 1 });
for (const g of ALL) cases.push({ garment: g, view: 'back', scale: 0.5 });
if (set === 'large') cases.length = 0;
if (set === 'large') cases.push({ garment: 'saree', view: 'front', scale: 4 }, { garment: 'lehenga', view: 'front', scale: 3 });
if (set === 'full') {
  for (const g of ['kurta', 'lehenga', 'saree', 'maxi-dress']) cases.push({ garment: g, view: 'front', scale: 1.6 });
  for (const g of ['shirt', 'jumpsuit']) cases.push({ garment: g, view: 'front', scale: 2 });
  for (const g of ['blouse', 'dupatta']) cases.push({ garment: g, view: 'front', scale: 2.6 });
  cases.push({ garment: 'lehenga', view: 'front', scale: 3 });
  cases.push({ garment: 'kurta', view: 'front', scale: 1, transparent: true, layers: { stage: false, shadow: false } });
  cases.push({ garment: 'jacket', view: 'front', scale: 3, transparent: true, layers: { stage: false } });
}

/** --layers=<json> overrides the layer flags of every case (bisecting a difference). */
const layerOverride = arg('layers', '') ? JSON.parse(arg('layers', '')) : null;
if (layerOverride) for (const c of cases) c.layers = { ...(c.layers ?? {}), ...layerOverride };
if (only.length) cases.splice(0, cases.length, ...cases.filter((c) => only.includes(`${c.garment}@${c.scale}`)));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: cpu ? ['--disable-accelerated-2d-canvas', '--disable-gpu'] : [] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`);
});
await page.goto(`${BASE}/lab.html?view=engine-render-compare&noop=1`, { waitUntil: 'networkidle', timeout: 180000 });

let worst = 0;
for (const c of cases) {
  const r = await page.evaluate(async ({ spec, withExport: exp, self: twice, dump: keep, newFirst: warmNew, projectPatch: patch }) => {
    const png = async (canvas) => {
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let str = '';
      for (let i = 0; i < bytes.length; i += 0x8000) str += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(str);
    };
    const dumps = {};
    const [{ getGarment }, kit, next, old, motif, exportModule] = await Promise.all([
      import('/src/assets/garments/index.js'),
      import('/src/dev/views/engine-render-kit.js'),
      import('/src/engine/garment/index.js'),
      import('/scripts/qa/engine-fixes/baseline/garment/render.js'),
      import('/src/engine/motif/index.js'),
      import('/src/engine/export/index.js'),
    ]);
    const garment = getGarment(spec.garment);
    const seed = { ...kit.withSampleMotifs(kit.labProject(garment), garment, spec.view), id: 'prj_ab0001' };
    const { borders: borderPatch, ...rest } = patch ?? {};
    const project = { ...seed, ...rest, borders: { ...seed.borders, ...Object.fromEntries(Object.entries(borderPatch ?? {}).map(([k, v]) => [k, { ...seed.borders[k], ...v }])) } };
    const resolvers = motif.createResolvers({ getAsset: () => null });
    const assets = await next.prepareGarmentAssets(project, garment, spec.view, { scale: spec.scale, resolvers });
    const options = { project, garment, viewId: spec.view, scale: spec.scale, assets, layers: spec.layers, transparent: spec.transparent };
    const make = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(1200 * spec.scale);
      canvas.height = Math.round(1500 * spec.scale);
      return canvas;
    };
    const read = (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const compare = (a, b) => {
      let max = 0;
      let changed = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
        if (d > 0) changed += 1;
        if (d > max) max = d;
      }
      return { max, changed };
    };
    const release = (canvas) => {
      canvas.width = 1;
      canvas.height = 1;
    };
    if (warmNew) {
      const w = make();
      next.renderGarment(w.getContext('2d'), options);
      release(w);
    }
    // Same starting state for every render: the grow-only scratch pools make edge anti-aliasing
    // depend on earlier, larger pieces (Skia rasterises paths that leave the canvas by its size).
    const reset = () => {
      old.releaseScratch();
      old.clearPieceCache();
      next.releaseScratch();
      next.clearPieceCache();
    };
    reset();
    const t0 = performance.now();
    const a = make();
    old.renderGarment(a.getContext('2d'), options);
    const A = read(a);
    if (keep) dumps.a = await png(a);
    const t1 = performance.now();
    release(a);
    reset();
    let noise = null;
    if (twice) {
      const a2 = make();
      old.renderGarment(a2.getContext('2d'), options);
      noise = compare(A, read(a2));
      release(a2);
    }
    reset();
    const b = make();
    next.renderGarment(b.getContext('2d'), options);
    const sync = compare(A, read(b));
    if (keep) dumps.b = await png(b);
    const t2 = performance.now();
    release(b);
    reset();
    const c = make();
    await next.renderGarmentAsync(c.getContext('2d'), options, {});
    const coop = compare(A, read(c));
    const t3 = performance.now();
    release(c);
    let viaExport = null;
    reset();
    if (exp && !spec.layers && !spec.transparent && Number.isInteger(spec.scale)) {
      const out = await exportModule.exportImage({ target: 'canvas', project, garment, viewId: spec.view, scale: spec.scale }, { resolvers });
      const bitmap = await createImageBitmap(out.blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const d = make();
      d.getContext('2d').drawImage(bitmap, 0, 0);
      viaExport = compare(A, read(d));
      release(d);
    }
    return { dumps, sync, coop, viaExport, noise, ms: { old: t1 - t0, sync: t2 - t1, coop: t3 - t2 }, failures: assets.failures.length };
  }, { spec: c, withExport, self, dump: Boolean(dump), newFirst, projectPatch }).catch((error) => ({ error: String(error?.message ?? error) }));
  const id = `${c.garment}:${c.view}@${c.scale}${c.transparent ? ' transparent' : ''}${c.layers ? ` ${JSON.stringify(c.layers)}` : ''}`;
  if (r.error) {
    worst = Infinity;
    console.log(`ERROR ${id}: ${r.error}`);
    continue;
  }
  if (dump && r.dumps) {
    const { mkdirSync, writeFileSync } = await import('node:fs');
    mkdirSync(dump, { recursive: true });
    for (const [k, v] of Object.entries(r.dumps)) writeFileSync(`${dump}/${c.garment}-${c.view}-${c.scale}-${k}.png`, Buffer.from(v, 'base64'));
  }
  const fmt = (x) => (x ? `max ${x.max} (${x.changed} px)` : '—');
  worst = Math.max(worst, r.sync.max, r.coop.max, r.viaExport?.max ?? 0);
  console.log(`${id.padEnd(52)} sync ${fmt(r.sync).padEnd(16)} coop ${fmt(r.coop).padEnd(16)} export ${fmt(r.viaExport).padEnd(16)}${self ? ` old-vs-old ${fmt(r.noise).padEnd(16)}` : ''} old ${r.ms.old.toFixed(0)} / new ${r.ms.sync.toFixed(0)} / coop ${r.ms.coop.toFixed(0)} ms`);
}
if (errors.length) console.log(`page errors:\n${[...new Set(errors)].join('\n')}`);
console.log(`worst difference vs the pre-change compositor: ${worst}`);
await browser.close();
process.exitCode = worst === 0 ? 0 : 1;
