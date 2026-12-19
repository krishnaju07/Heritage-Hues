#!/usr/bin/env node
/**
 * Canvas smoothness probe: records animation-frame intervals while a motif is
 * dragged, the view is wheel-zoomed and panned in the canvas-playground lab.
 *
 *   node scripts/qa/canvas/perf.mjs [--garment=saree] [--dpr=2]
 *
 * Prints median / p95 / worst frame time per gesture.
 */
import { chromium } from 'playwright';

const rest = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const garment = flag('garment', 'kurta');
const dpr = Number(flag('dpr', 1));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr })).newPage();
await page.goto(`http://localhost:5173/lab.html?view=canvas-playground&motifs=8&garment=${garment}`, { waitUntil: 'load', timeout: 60000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas');
await page.waitForTimeout(3000);

const startRecording = () =>
  page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const tick = (now) => {
      window.__frames.push(now - last);
      last = now;
      if (window.__recording) requestAnimationFrame(tick);
    };
    window.__recording = true;
    requestAnimationFrame(tick);
  });
const stopRecording = async () => {
  const frames = await page.evaluate(() => {
    window.__recording = false;
    return window.__frames.slice(1);
  });
  const sorted = [...frames].sort((a, b) => a - b);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;
  return `frames ${frames.length}, median ${pick(0.5).toFixed(1)} ms, p95 ${pick(0.95).toFixed(1)} ms, worst ${(sorted.at(-1) ?? 0).toFixed(1)} ms`;
};
const client = (gx, gy) =>
  page.evaluate(
    ([x, y]) => {
      const r = document.querySelector('[aria-roledescription="design canvas"]').getBoundingClientRect();
      const e = window.__canvasLab.useEditorStore.getState();
      return { x: r.left + e.pan.x + x * e.zoom, y: r.top + e.pan.y + y * e.zoom };
    },
    [gx, gy],
  );

for (const round of [1, 2]) {
console.log(`round ${round}${round === 1 ? ' (cold caches)' : ' (warm)'}`);
const first = await page.evaluate(() => {
  const { useProjectStore, useEditorStore } = window.__canvasLab;
  return useProjectStore.getState().project.motifs[useEditorStore.getState().view][0];
});
const p = await client(first.x, first.y);
await page.mouse.move(p.x, p.y);
await page.mouse.down();
await startRecording();
for (let i = 1; i <= 90; i += 1) {
  await page.mouse.move(p.x + Math.sin(i / 9) * 160, p.y + i * 2);
  await page.waitForTimeout(8);
}
console.log(`motif drag:  ${await stopRecording()}`);
await page.mouse.up();

await page.mouse.move(720, 450);
await page.keyboard.down('Control');
await startRecording();
for (let i = 0; i < 40; i += 1) {
  await page.mouse.wheel(0, i < 20 ? -40 : 40);
  await page.waitForTimeout(12);
}
console.log(`wheel zoom:  ${await stopRecording()}`);
await page.keyboard.up('Control');

await startRecording();
for (let i = 0; i < 60; i += 1) {
  await page.mouse.wheel(i < 30 ? 12 : -12, 8);
  await page.waitForTimeout(10);
}
console.log(`wheel pan:   ${await stopRecording()}`);
await page.evaluate(() => window.__canvasLab.useProjectStore.getState().undo());
await page.waitForTimeout(1500);
}
await browser.close();
