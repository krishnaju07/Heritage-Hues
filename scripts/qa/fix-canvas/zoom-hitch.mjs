#!/usr/bin/env node
/**
 * Zoom hitch probe: what a person feels when a zoom crosses into a new render
 * resolution. Loads the canvas playground, rests (so idle pre-warming can run),
 * then zooms in steps without animation and records animation-frame intervals
 * for 2.5 s after each step (the settle delay plus the engine render).
 *
 *   node scripts/qa/fix-canvas/zoom-hitch.mjs [--garment=kurta] [--dpr=1] [--idle=6000] [--rest=3500]
 *
 * --idle: rest after load before the first zoom; --rest: rest between zoom steps.
 * Prints the worst frame and the number of frames over 50 ms per step.
 */
import { chromium } from 'playwright';

const rest = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const garment = flag('garment', 'kurta');
const dpr = Number(flag('dpr', 1));
const idle = Number(flag('idle', 6000));
const restMs = Number(flag('rest', 3500));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr })).newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:5173/lab.html?view=canvas-playground&motifs=6&garment=${garment}`, { waitUntil: 'load', timeout: 90000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas', { timeout: 60000 });
await page.waitForTimeout(idle);

const fitZoom = await page.evaluate(() => window.__canvasLab.useEditorStore.getState().fitZoom);

const zoomStep = (zoom) =>
  page.evaluate(async (z) => {
    const { getCanvasApi } = await import('/src/components/canvas/canvasApi.js');
    const frames = [];
    let last = performance.now();
    let recording = true;
    const tick = (now) => {
      frames.push(now - last);
      last = now;
      if (recording) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    getCanvasApi().zoomTo(z, { animate: false });
    await new Promise((resolve) => setTimeout(resolve, 2500));
    recording = false;
    const sorted = frames.slice(1).sort((a, b) => a - b);
    return { worst: sorted.at(-1) ?? 0, over50: sorted.filter((f) => f > 50).length, frames: sorted.length };
  }, zoom);

console.log(`garment ${garment}, dpr ${dpr}, fit zoom ${fitZoom.toFixed(3)}, idle ${idle} ms, rest ${restMs} ms`);
for (const [label, factor] of [
  ['fit ×1.7 (new scale)', 1.7],
  ['fit ×2.7 (new scale)', 2.7],
  ['back to fit (reuse)', 1],
  ['fit ×1.7 again (cached)', 1.7],
]) {
  const r = await zoomStep(fitZoom * factor);
  console.log(`${label.padEnd(26)} zoom ${(fitZoom * factor).toFixed(3)}: worst frame ${r.worst.toFixed(0)} ms, frames > 50 ms: ${r.over50} of ${r.frames}`);
  await page.waitForTimeout(restMs);
}
console.log(errors.length ? `console errors:\n${[...new Set(errors)].join('\n')}` : 'no console errors');
await browser.close();
