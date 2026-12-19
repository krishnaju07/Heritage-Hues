#!/usr/bin/env node
/**
 * Canvas QA: drives the canvas-playground lab view through every gesture and
 * checks the document / editor state after each step, saving screenshots.
 *
 *   node scripts/qa/canvas/interact.mjs <outDir> [--theme=dark] [--garment=kurta]
 *
 * Prints one line per check ("ok" / "FAIL") and any console errors; exit
 * code 1 when a check fails.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/canvas/interact.mjs <outDir> [--theme=dark] [--garment=kurta]');
  process.exit(2);
}
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
mkdirSync(outDir, { recursive: true });

const url = `http://localhost:5173/lab.html?view=canvas-playground&motifs=6&garment=${flag('garment', 'kurta')}&theme=${flag('theme', 'light')}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};
const shot = (name) => page.screenshot({ path: `${outDir}/${name}.png` });
const pause = (ms = 350) => page.waitForTimeout(ms);

const state = () =>
  page.evaluate(() => {
    const { useProjectStore, useEditorStore } = window.__canvasLab;
    const p = useProjectStore.getState();
    const e = useEditorStore.getState();
    return {
      motifs: p.project.motifs[e.view].map((m) => ({ id: m.id, x: m.x, y: m.y, w: m.width, h: m.height, r: m.rotation, locked: m.locked, groupId: m.groupId, flipX: m.flipX })),
      selection: e.selection,
      hover: e.hover,
      zoom: e.zoom,
      pan: e.pan,
      past: p.past.length,
      clipboard: e.clipboard?.kind ?? null,
    };
  });
const toClient = (gx, gy) =>
  page.evaluate(
    ([x, y]) => {
      const el = document.querySelector('[aria-roledescription="design canvas"]');
      const r = el.getBoundingClientRect();
      const e = window.__canvasLab.useEditorStore.getState();
      return { x: r.left + e.pan.x + x * e.zoom, y: r.top + e.pan.y + y * e.zoom };
    },
    [gx, gy],
  );
const editor = (fn, ...args) => page.evaluate(([f, a]) => window.__canvasLab.useEditorStore.getState()[f](...a), [fn, args]);
const drag = async (from, to, { steps = 12, modifiers = [] } = {}) => {
  for (const key of modifiers) await page.keyboard.down(key);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  await page.mouse.up();
  for (const key of modifiers) await page.keyboard.up(key);
  await pause();
};

try {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForSelector('[aria-roledescription="design canvas"] canvas', { timeout: 20000 });
  await pause(2500);
  await shot('01-loaded');
  let s = await state();
  check('playground seeded six motifs', s.motifs.length === 6, `${s.motifs.length}`);
  const [m0, m1] = s.motifs;

  // Select by click
  let p = await toClient(m0.x, m0.y);
  await page.mouse.click(p.x, p.y);
  await pause();
  s = await state();
  check('click selects a motif', s.selection.type === 'motifs' && s.selection.ids[0] === m0.id, JSON.stringify(s.selection));
  await shot('02-selected');

  // Drag (one history step)
  const pastBefore = s.past;
  await drag(p, { x: p.x + 60, y: p.y + 40 });
  s = await state();
  const moved = s.motifs.find((m) => m.id === m0.id);
  const tolerance = 6 / s.zoom + 0.5; // guides may snap it by up to 6 screen px
  check('drag moves the motif', Math.abs(moved.x - (m0.x + 60 / s.zoom)) <= tolerance && Math.abs(moved.y - (m0.y + 40 / s.zoom)) <= tolerance, `${moved.x.toFixed(1)},${moved.y.toFixed(1)}`);
  check('drag is one undo step', s.past === pastBefore + 1, `${pastBefore} → ${s.past}`);
  await page.evaluate(() => window.__canvasLab.useProjectStore.getState().undo());
  await pause();
  s = await state();
  check('undo restores the motif', s.motifs.find((m) => m.id === m0.id).x === m0.x);
  await shot('03-after-undo');

  // Snap to the garment centre line (x = 600)
  p = await toClient(m0.x, m0.y);
  const target = await toClient(597, m0.y);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 14 });
  await pause(150);
  await shot('04-guide-visible');
  await page.mouse.up();
  await pause();
  s = await state();
  check('snaps to the garment centre line', Math.abs(s.motifs.find((m) => m.id === m0.id).x - 600) < 0.01, `${s.motifs.find((m) => m.id === m0.id).x}`);
  await page.evaluate(() => window.__canvasLab.useProjectStore.getState().undo());
  await pause();
  s = await state();

  // Shift-click multi-select
  const a = s.motifs.find((m) => m.id === m0.id);
  p = await toClient(a.x, a.y);
  await page.mouse.click(p.x, p.y);
  const q = await toClient(m1.x, m1.y);
  await page.keyboard.down('Shift');
  await page.mouse.click(q.x, q.y);
  await page.keyboard.up('Shift');
  await pause();
  s = await state();
  check('shift-click adds to the selection', s.selection.type === 'motifs' && s.selection.ids.length >= 2, JSON.stringify(s.selection.ids));
  await shot('05-multi');

  // Marquee from the workspace corner
  const tl = await toClient(-60, 380);
  const br = await toClient(1150, 760);
  await drag({ x: Math.max(tl.x, 330), y: tl.y }, br, { steps: 10 });
  s = await state();
  check('marquee selects motifs it touches (locked excluded)', s.selection.type === 'motifs' && s.selection.ids.length >= 3, JSON.stringify(s.selection.ids));
  await shot('06-marquee');

  // Resize with the bottom-right handle (keeps ratio)
  await editor('clearSelection');
  s = await state();
  const r0 = s.motifs[0];
  p = await toClient(r0.x, r0.y);
  await page.mouse.click(p.x, p.y);
  await pause();
  const corner = await toClient(r0.x + r0.w / 2 + 2 / s.zoom, r0.y + r0.h / 2 + 2 / s.zoom);
  await drag(corner, { x: corner.x + 40, y: corner.y + 40 }, { steps: 10 });
  s = await state();
  const r1 = s.motifs.find((m) => m.id === r0.id);
  check('corner handle resizes and keeps the ratio', r1.w > r0.w + 20 && Math.abs(r1.w / r1.h - r0.w / r0.h) < 0.02, `${r0.w}x${r0.h} → ${r1.w.toFixed(1)}x${r1.h.toFixed(1)}`);
  await shot('07-resized');

  // Rotate with Shift (15° steps)
  const top = await toClient(r1.x, r1.y - r1.h / 2);
  const rot = { x: top.x, y: top.y - 28 };
  await drag(rot, { x: rot.x + 90, y: rot.y + 25 }, { steps: 10, modifiers: ['Shift'] });
  s = await state();
  const r2 = s.motifs.find((m) => m.id === r0.id);
  check('rotation snaps to 15° with Shift', r2.r !== 0 && Math.abs(r2.r / 15 - Math.round(r2.r / 15)) < 1e-6, `${r2.r}`);
  await shot('08-rotated');

  // Keyboard nudge
  await page.focus('[aria-roledescription="design canvas"]');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  await pause();
  s = await state();
  const r3 = s.motifs.find((m) => m.id === r0.id);
  check('arrow keys nudge (1, Shift 10)', Math.abs(r3.x - r2.x - 2) < 1e-6 && Math.abs(r3.y - r2.y - 10) < 1e-6, `${(r3.x - r2.x).toFixed(2)},${(r3.y - r2.y).toFixed(2)}`);

  // Context menu → Duplicate
  p = await toClient(r3.x, r3.y);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  await pause();
  await shot('09-context-menu');
  const before = s.motifs.length;
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await pause();
  s = await state();
  check('context menu duplicates', s.motifs.length === before + 1, `${before} → ${s.motifs.length}`);

  // Region click + region menu
  const body = await toClient(600, 1050);
  await editor('clearSelection');
  await page.mouse.click(body.x, body.y);
  await pause();
  s = await state();
  check('click selects a region', s.selection.type === 'region', JSON.stringify(s.selection));
  await page.mouse.click(body.x, body.y, { button: 'right' });
  await pause();
  await shot('10-region-menu');
  await page.keyboard.press('Escape');

  // Zoom with ctrl+wheel around the pointer
  const z0 = (await state()).zoom;
  await page.mouse.move(body.x, body.y);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -300);
  await page.keyboard.up('Control');
  await pause(500);
  s = await state();
  check('ctrl+wheel zooms in', s.zoom > z0 * 1.3, `${z0.toFixed(3)} → ${s.zoom.toFixed(3)}`);
  await shot('11-zoomed');

  // Space + drag pans
  const pan0 = s.pan;
  await page.mouse.move(700, 450);
  await page.keyboard.down('Space');
  await drag({ x: 700, y: 450 }, { x: 600, y: 380 });
  await page.keyboard.up('Space');
  s = await state();
  check('space + drag pans', Math.abs(s.pan.x - pan0.x + 100) < 2 && Math.abs(s.pan.y - pan0.y + 70) < 2, `${(s.pan.x - pan0.x).toFixed(1)},${(s.pan.y - pan0.y).toFixed(1)}`);

  // Fit via toolbar zoom menu
  await page.getByRole('button', { name: /^Zoom \d+ percent$/ }).click();
  await pause();
  await page.getByRole('menuitem', { name: /Fit to screen/ }).click();
  await pause(600);
  s = await state();
  check('fit to screen restores the fit zoom', Math.abs(s.zoom - z0) < 0.01, `${s.zoom.toFixed(3)} vs ${z0.toFixed(3)}`);

  // Compare mode
  await page.getByRole('button', { name: 'Compare with the original' }).click();
  await page.waitForTimeout(2500);
  await shot('12-compare');
  const handle = page.getByRole('slider', { name: /Compare divider/ });
  check('compare divider is present', (await handle.count()) === 1);
  await handle.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await pause();
  const pos = await page.evaluate(() => window.__canvasLab.useEditorStore.getState().compare.position);
  check('divider moves with the keyboard', Math.abs(pos - 0.6) < 0.001, `${pos}`);
  await shot('13-compare-moved');
  await page.getByRole('button', { name: 'Compare with the original' }).click();

  // Loupe
  await page.getByRole('button', { name: 'Detail loupe' }).click();
  await page.waitForTimeout(2500);
  const lp = await toClient(600, 900);
  await page.mouse.move(lp.x, lp.y, { steps: 4 });
  await pause(300);
  await shot('14-loupe');
  await page.getByRole('button', { name: 'Detail loupe' }).click();

  // Drag a library tile onto the canvas (HTML5 DnD)
  const count0 = (await state()).motifs.length;
  const drop = await toClient(780, 640);
  await page.locator('aside button[draggable="true"]').first().dragTo(page.locator('[aria-roledescription="design canvas"]'), {
    targetPosition: await page.evaluate(([x, y]) => {
      const r = document.querySelector('[aria-roledescription="design canvas"]').getBoundingClientRect();
      return { x: x - r.left, y: y - r.top };
    }, [drop.x, drop.y]),
  });
  await pause(800);
  s = await state();
  const placed = s.motifs[s.motifs.length - 1];
  check('dropping a library tile places a motif at the drop point', s.motifs.length === count0 + 1 && Math.abs(placed.x - 780) < 3 && Math.abs(placed.y - 640) < 3, placed ? `${placed.x.toFixed(1)},${placed.y.toFixed(1)}` : 'none');
  await shot('15-dropped');

  // Grid on
  await editor('setGrid', { visible: true, snap: true });
  await pause(400);
  await shot('16-grid');

  // Preview mode hides interaction
  await editor('setMode', 'preview');
  await pause(400);
  await shot('17-preview');
  await editor('setMode', 'edit');
} catch (error) {
  failures += 1;
  console.log(`FAIL script — ${error.message}`);
  await shot('99-error').catch(() => {});
} finally {
  console.log(errors.length ? `console errors:\n${[...new Set(errors)].join('\n')}` : 'no console errors');
  await browser.close();
  process.exitCode = failures ? 1 : 0;
}
