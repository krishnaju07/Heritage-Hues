#!/usr/bin/env node
// File drop: builds a PNG in the page, drops it on the canvas, expects an upload + a placed motif.
// node scripts/qa/canvas/filedrop.mjs <outDir>
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto('http://localhost:5173/lab.html?view=canvas-playground&motifs=0&garment=kurta', { waitUntil: 'load', timeout: 60000 });
await page.waitForSelector('[aria-roledescription="design canvas"] canvas');
await page.waitForTimeout(3000);
const result = await page.evaluate(async () => {
  const c = document.createElement('canvas');
  c.width = 200;
  c.height = 100;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c9a15a';
  ctx.beginPath();
  ctx.ellipse(100, 50, 90, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'gold-oval.png', { type: 'image/png' });
  const dt = new DataTransfer();
  dt.items.add(file);
  const target = document.querySelector('[aria-roledescription="design canvas"]');
  const r = target.getBoundingClientRect();
  const at = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true, dataTransfer: dt };
  target.dispatchEvent(new DragEvent('dragenter', at));
  target.dispatchEvent(new DragEvent('dragover', at));
  target.dispatchEvent(new DragEvent('drop', at));
  await new Promise((r2) => setTimeout(r2, 2500));
  const { useProjectStore, useEditorStore } = window.__canvasLab;
  const motifs = useProjectStore.getState().project.motifs.front;
  return { count: motifs.length, last: motifs.at(-1) && { name: motifs.at(-1).name, kind: motifs.at(-1).source.kind, w: motifs.at(-1).width, h: motifs.at(-1).height }, selection: useEditorStore.getState().selection };
});
console.log(JSON.stringify(result));
await page.waitForTimeout(800);
await page.screenshot({ path: `${outDir}/f1-file-dropped.png` });
console.log(errors.length ? `errors:\n${errors.join('\n')}` : 'no console errors');
await browser.close();
