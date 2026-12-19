#!/usr/bin/env node
/**
 * Transformer handles on a phone (390 × 844, touch, dpr 2): screenshots of a
 * selected motif at fit zoom and zoomed in, plus touch checks that the handles
 * are comfortable targets without swallowing a small motif:
 *   1. at fit zoom, dragging from the middle of the motif moves it (no resize);
 *   2. at fit zoom, a touch 14 px outside the bottom-right corner grabs that handle;
 *   3. zoomed in, the right edge handle stretches the width only.
 *
 *   node scripts/qa/fix-canvas/handles.mjs <outDir> [--theme=dark]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/fix-canvas/handles.mjs <outDir> [--theme=dark]');
  process.exit(2);
}
const theme = rest.find((a) => a.startsWith('--theme='))?.split('=')[1] ?? 'light';
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};
const cdp = await context.newCDPSession(page);
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: i + 1 })) });
const touchDrag = async (from, to, steps = 8) => {
  await touch('touchStart', [from]);
  for (let i = 1; i <= steps; i += 1) await touch('touchMove', [{ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }]);
  await touch('touchEnd', []);
  await page.waitForTimeout(500);
};
const motif = () =>
  page.evaluate(() => {
    const { useProjectStore, useEditorStore } = window.__canvasLab;
    const m = useProjectStore.getState().project.motifs.front[0];
    const e = useEditorStore.getState();
    const r = document.querySelector('[aria-roledescription="design canvas"]').getBoundingClientRect();
    const sx = (x) => r.left + e.pan.x + x * e.zoom;
    const sy = (y) => r.top + e.pan.y + y * e.zoom;
    return { id: m.id, x: m.x, y: m.y, w: m.width, h: m.height, zoom: e.zoom, cx: sx(m.x), cy: sy(m.y), right: sx(m.x + m.width / 2), bottom: sy(m.y + m.height / 2), past: useProjectStore.getState().past.length };
  });
const select = () =>
  page.evaluate(() => {
    const { useProjectStore, useEditorStore } = window.__canvasLab;
    useEditorStore.getState().select({ type: 'motifs', ids: [useProjectStore.getState().project.motifs.front[0].id] });
  });
const undo = () => page.evaluate(() => window.__canvasLab.useProjectStore.getState().undo());

try {
  await page.goto(`http://localhost:5173/lab.html?view=canvas-playground&motifs=2&garment=kurta&theme=${theme}`, { waitUntil: 'load', timeout: 90000 });
  await page.waitForSelector('[aria-roledescription="design canvas"] canvas', { timeout: 60000 });
  await page.waitForTimeout(4000);
  await select();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${outDir}/h1-fit-selected.png` });

  let m0 = await motif();
  console.log(`motif on screen at fit: ${(m0.w * m0.zoom).toFixed(0)} × ${(m0.h * m0.zoom).toFixed(0)} px (zoom ${m0.zoom.toFixed(3)})`);
  await touchDrag({ x: m0.cx, y: m0.cy }, { x: m0.cx + 30, y: m0.cy + 24 });
  let m1 = await motif();
  check('fit: dragging the middle moves the motif', m1.x !== m0.x && m1.w === m0.w, `x ${m0.x.toFixed(1)} → ${m1.x.toFixed(1)}, w ${m0.w} → ${m1.w.toFixed(1)}`);
  if (m1.past > m0.past) await undo();
  await page.waitForTimeout(400);

  await select();
  await page.waitForTimeout(400);
  m0 = await motif();
  await touchDrag({ x: m0.right + 14, y: m0.bottom + 14 }, { x: m0.right + 44, y: m0.bottom + 44 });
  m1 = await motif();
  check('fit: a touch 14 px outside the corner resizes', m1.w > m0.w + 5, `w ${m0.w} → ${m1.w.toFixed(1)}`);
  if (m1.past > m0.past) await undo();
  await page.waitForTimeout(400);

  await page.evaluate(async () => {
    const { getCanvasApi } = await import('/src/components/canvas/canvasApi.js');
    const { useProjectStore } = window.__canvasLab;
    const m = useProjectStore.getState().project.motifs.front[0];
    getCanvasApi().centerOn({ x: m.x - m.width, y: m.y - m.height, width: m.width * 2, height: m.height * 2 }, { animate: false, padding: 0 });
  });
  await select();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${outDir}/h2-zoomed-selected.png` });
  m0 = await motif();
  console.log(`motif on screen zoomed: ${(m0.w * m0.zoom).toFixed(0)} × ${(m0.h * m0.zoom).toFixed(0)} px (zoom ${m0.zoom.toFixed(3)})`);
  await touchDrag({ x: m0.right + 3, y: m0.cy }, { x: m0.right + 43, y: m0.cy });
  m1 = await motif();
  check('zoomed: the right edge handle stretches the width only', m1.w > m0.w + 5 && Math.abs(m1.h - m0.h) < 0.5, `w ${m0.w} → ${m1.w.toFixed(1)}, h ${m0.h} → ${m1.h.toFixed(1)}`);
  await page.screenshot({ path: `${outDir}/h3-zoomed-stretched.png` });
} catch (error) {
  failures += 1;
  console.log(`FAIL script — ${error.message}`);
} finally {
  console.log(errors.length ? `console errors:\n${[...new Set(errors)].join('\n')}` : 'no console errors');
  await browser.close();
  process.exitCode = failures ? 1 : 0;
}
