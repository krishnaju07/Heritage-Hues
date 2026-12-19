#!/usr/bin/env node
/**
 * Zoom hitch probe: what a person feels when a zoom crosses into a new render
 * resolution. Loads the canvas playground, rests (so idle pre-warming can run),
 * then zooms in steps without animation and records animation-frame intervals
 * for 3 s after each step. Frames are split by when they started:
 *   response: the first 1.2 s (the 320 ms settle delay plus the sharper render);
 *   idle:     the rest, where any warm-up for the next zoom runs while nobody touches anything.
 *
 *   node scripts/qa/fix-canvas/zoom-hitch.mjs [--garment=kurta] [--dpr=1] [--idle=12000] [--rest=3500]
 *
 * --idle: rest after load before the first zoom; --rest: extra rest between zoom steps.
 * Prints the worst frame and the number of frames over 50 ms per window.
 */
import { chromium } from 'playwright';

const rest = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const garment = flag('garment', 'kurta');
const dpr = Number(flag('dpr', 1));
const idle = Number(flag('idle', 12000));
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
    const RESPONSE_MS = 1200;
    const TOTAL_MS = 3000;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const frames = [];
    const start = performance.now();
    let last = start;
    await new Promise((resolve) => {
      const tick = (now) => {
        // a frame belongs to the window it started in, however long it ran
        frames.push({ at: last - start, ms: now - last });
        last = now;
        if (now - start < TOTAL_MS) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
      getCanvasApi().zoomTo(z, { animate: false });
    });
    const summary = (list) => ({ worst: Math.max(0, ...list.map((f) => f.ms)), over50: list.filter((f) => f.ms > 50).length, frames: list.length });
    return { response: summary(frames.filter((f) => f.at < RESPONSE_MS)), idle: summary(frames.filter((f) => f.at >= RESPONSE_MS)) };
  }, zoom);

console.log(`garment ${garment}, dpr ${dpr}, fit zoom ${fitZoom.toFixed(3)}, idle ${idle} ms, rest ${restMs} ms`);
for (const [label, factor] of [
  ['fit ×1.7 (new scale)', 1.7],
  ['fit ×2.7 (new scale)', 2.7],
  ['back to fit (reuse)', 1],
  ['fit ×1.7 again (cached)', 1.7],
]) {
  const { response, idle: after } = await zoomStep(fitZoom * factor);
  console.log(
    `${label.padEnd(26)} zoom ${(fitZoom * factor).toFixed(3)}: response worst ${response.worst.toFixed(0)} ms (${response.over50} of ${response.frames} > 50 ms)` +
      ` | idle worst ${after.worst.toFixed(0)} ms (${after.over50} of ${after.frames} > 50 ms)`,
  );
  await page.waitForTimeout(restMs);
}
console.log(errors.length ? `console errors:\n${[...new Set(errors)].join('\n')}` : 'no console errors');
await browser.close();
