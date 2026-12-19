#!/usr/bin/env node
/**
 * Full Atelier walkthrough for the editor integration pass.
 *
 *   node scripts/qa/fix-editor/walkthrough.mjs <outDir> [--w=1440] [--h=900] [--theme=dark]
 *        [--mobile] [--path=/studio/new?garment=kurta] [--only=open,colour,...]
 *
 * Steps: open (link replaced by /studio/<id>), colour a region, add a print and change its
 * repeat, add a motif from the library, apply a border preset, undo / redo, save now (⌘S),
 * preview, present, Keep & export with a real keepsake download, then Back. Every step checks
 * the stores (the same module instances the app uses) and writes a screenshot.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/fix-editor/walkthrough.mjs <outDir> [options]');
  process.exit(2);
}
const flag = (name, fallback) => {
  const hit = rest.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const has = (name) => rest.includes(`--${name}`);
const mobile = has('mobile');
const width = Number(flag('w', mobile ? 390 : 1440));
const height = Number(flag('h', mobile ? 844 : 900));
const theme = flag('theme', 'light');
const path = flag('path', '/studio/new?garment=kurta');
const only = flag('only', '');
const wants = (step) => !only || only.split(',').includes(step);
const layout = width >= 1280 ? 'desktop' : width >= 768 ? 'tablet' : 'phone';

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: mobile,
  hasTouch: mobile,
  acceptDownloads: true,
});
await context.addInitScript((themeValue) => {
  if (window.location.protocol !== 'http:') return; // about:blank after Back has no storage
  window.sessionStorage.setItem('hues:welcomed', '1');
  window.localStorage.setItem('hues:theme', themeValue);
  window.localStorage.setItem(
    'hues:onboarding-seen',
    JSON.stringify({ version: 1, outcome: 'skipped' }),
  );
}, theme);
const page = await context.newPage();
// Other agents edit files while this runs: keep the page on the code it loaded (no HMR).
if (!has('hmr')) await page.routeWebSocket(/\/\/localhost:5173\//, () => {});
const logs = [];
const results = [];
const hmr = [];
page.on('console', (m) => {
  if (m.type() === 'error') logs.push(`[console.error] ${m.text()}`);
  else if (m.text().includes('[vite]')) hmr.push(m.text());
});
page.on('framenavigated', (frame) => {
  if (frame === page.mainFrame()) hmr.push(`[navigated] ${frame.url()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const pass = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};
const shot = async (name) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(outDir, `${name}.png`) });
};

/** The stores module the app actually loaded (Vite may have added an HMR timestamp). */
async function snapshot() {
  return page.evaluate(async () => {
    const url =
      performance
        .getEntriesByType('resource')
        .map((e) => e.name)
        .find((n) => /\/src\/stores\/index\.js(\?|$)/.test(n)) ?? '/src/stores/index.js';
    const m = await import(url);
    const s = m.useProjectStore.getState();
    const e = m.useEditorStore.getState();
    const p = s.project;
    const regions = p
      ? Object.fromEntries(
          Object.entries(p.regions).map(([k, r]) => [
            k,
            { color: r.color, prints: r.prints.map((l) => l.repeat) },
          ]),
        )
      : {};
    const borders = p
      ? Object.fromEntries(Object.entries(p.borders).map(([k, b]) => [k, b.presetId]))
      : {};
    return {
      id: p?.id ?? null,
      name: p?.name ?? null,
      garmentId: p?.garmentId ?? null,
      status: s.status,
      save: s.save?.status,
      stored: Boolean(p) && p === s.persisted,
      past: s.past.length,
      future: s.future.length,
      motifs: p ? p.motifs.front.length + p.motifs.back.length : 0,
      regions,
      borders,
      selection: e.selection,
      mode: e.mode,
      panels: e.panels,
    };
  });
}

/** Screen point of a garment point on the canvas (screen = pan + g × zoom). */
async function canvasPoint(gx, gy) {
  return page.evaluate(
    async ([x, y]) => {
      const url =
        performance
          .getEntriesByType('resource')
          .map((e) => e.name)
          .find((n) => /\/src\/stores\/index\.js(\?|$)/.test(n)) ?? '/src/stores/index.js';
      const { useEditorStore } = await import(url);
      const { zoom, pan } = useEditorStore.getState();
      const rect = document
        .querySelector('[aria-roledescription="design canvas"]')
        .getBoundingClientRect();
      return { x: rect.left + pan.x + x * zoom, y: rect.top + pan.y + y * zoom };
    },
    [gx, gy],
  );
}

async function clickCanvas(gx, gy) {
  const point = await canvasPoint(gx, gy);
  if (mobile) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  await page.waitForTimeout(500);
}

async function openInspector() {
  if (layout === 'phone') {
    await page.getByRole('navigation', { name: 'Studio panels' }).getByRole('button', { name: 'Inspect' }).click();
  } else if (layout === 'tablet') {
    const toggle = page.getByRole('button', { name: /^(Inspect selection|Show inspector)$/ }).first();
    if (await toggle.isVisible()) await toggle.click();
  }
  await page.waitForTimeout(700);
}

async function closePhoneSheet() {
  if (layout !== 'phone') return;
  const dialog = page.getByRole('dialog').last();
  if (await dialog.isVisible().catch(() => false)) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }
}

async function openLibraryTab(id, label) {
  if (layout === 'phone') {
    await page.getByRole('navigation', { name: 'Studio panels' }).getByRole('button', { name: 'Library' }).click();
    await page.waitForTimeout(700);
    await page.getByRole('group', { name: 'Library sections' }).getByRole('button', { name: label }).click();
  } else {
    const tab = page.locator(`[data-rail-tab="${id}"]`);
    if ((await tab.getAttribute('aria-pressed')) !== 'true') await tab.click();
  }
  await page.waitForTimeout(1200);
}

const libraryRegion = (label) => page.getByRole('region', { name: label }).first();

try {
  // 1. open: the /studio/new link is replaced by /studio/<id>.
  await page.goto(`http://localhost:5173${path}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForURL(/\/studio\/prj_/, { timeout: 120000 });
  await page.waitForSelector('[aria-roledescription="design canvas"] canvas', { timeout: 120000 });
  await page.waitForTimeout(6000);
  let s = await snapshot();
  pass('open', s.status === 'ready' && page.url().includes(s.id), `${page.url()} · ${s.garmentId} · "${s.name}"`);
  await shot('01-open');
  const start = s;

  if (wants('colour')) {
    await clickCanvas(600, 1050);
    s = await snapshot();
    const regionId = s.selection.type === 'region' ? s.selection.id : null;
    await openInspector();
    await page.getByRole('button', { name: /Base colour/ }).first().click();
    await page.waitForTimeout(600);
    const story = page.getByRole('group', { name: 'Colour story' }).last();
    const swatches = story.getByRole('button');
    const count = await swatches.count();
    const before = regionId ? s.regions[regionId]?.color : null;
    for (let i = 0; i < count; i += 1) {
      await swatches.nth(i).click();
      await page.waitForTimeout(300);
      s = await snapshot();
      if (regionId && s.regions[regionId]?.color !== before) break;
    }
    await shot('02-colour');
    pass('colour a region', Boolean(regionId) && s.regions[regionId].color !== before, `${regionId}: ${before} → ${regionId ? s.regions[regionId].color : '-'}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    if (wants('repeat')) {
      await page.getByRole('button', { name: 'Add print' }).first().click();
      await page.waitForTimeout(1200);
      const halfDrop = page.getByRole('radio', { name: /half/i }).first();
      await halfDrop.check({ force: true });
      await page.waitForTimeout(1500);
      s = await snapshot();
      await shot('03-repeat');
      pass('change a print repeat', s.regions[regionId]?.prints.includes('half-drop'), JSON.stringify(s.regions[regionId]?.prints));
    }
    await closePhoneSheet();
    if (layout === 'phone') {
      // The garment refit above the sheet; once it closes the canvas should refine to full size.
      await page.waitForTimeout(9000);
      await shot('03b-after-sheet');
      const images = await page.evaluate(() =>
        (window.Konva?.stages ?? []).flatMap((stage) =>
          stage.find('Image').map((n) => `${n.image()?.width ?? 0}x${n.image()?.height ?? 0}@${n.width().toFixed(0)}`),
        ),
      );
      const view = await snapshot();
      console.log(`canvas images after the sheet: ${images.join(' ')} (zoom panels ${JSON.stringify(view.panels)})`);
    }
  }

  if (wants('motif')) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const before = (await snapshot()).motifs;
    await openLibraryTab('ajrakh', 'Ajrakh');
    await libraryRegion('Ajrakh').locator('button[draggable="true"]').first().click();
    await page.waitForTimeout(2500);
    s = await snapshot();
    await shot('04-motif');
    pass('add a motif from the library', s.motifs === before + 1 && s.selection.type === 'motifs', `motifs ${before} → ${s.motifs}`);
    await closePhoneSheet();
  }

  if (wants('border')) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await openLibraryTab('borders', 'Borders');
    await libraryRegion('Borders').getByRole('button', { name: /^Kangura battlement/ }).first().click();
    await page.waitForTimeout(2500);
    s = await snapshot();
    const applied = Object.entries(s.borders).find(([k, v]) => v && v !== start.borders[k]);
    await shot('05-border');
    pass('add a border preset', Boolean(applied), applied ? `${applied[0]} = ${applied[1]}` : JSON.stringify(s.borders));
    await closePhoneSheet();

    if (wants('undo') && applied) {
      await page.locator('body').click({ position: { x: 2, y: 2 }, force: true }).catch(() => {});
      await page.keyboard.press('Control+z');
      await page.waitForTimeout(1500);
      const undone = await snapshot();
      await page.keyboard.press('Control+Shift+z');
      await page.waitForTimeout(1500);
      const redone = await snapshot();
      await shot('06-redo');
      pass('undo / redo', undone.borders[applied[0]] !== applied[1] && redone.borders[applied[0]] === applied[1], `${applied[1]} → ${undone.borders[applied[0]]} → ${redone.borders[applied[0]]}`);
    }
  }

  if (wants('save')) {
    await page.keyboard.press('Control+s');
    const toast = await page
      .getByText('Saved.', { exact: true })
      .first()
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true, () => false);
    await shot('06b-saved');
    s = await snapshot();
    pass('save now (Ctrl+S)', s.stored && s.save === 'saved', `stored=${s.stored} save=${s.save} toast=${toast}`);
  }

  if (wants('preview')) {
    await page.keyboard.press('p');
    await page.waitForTimeout(1500);
    s = await snapshot();
    await shot('07-preview');
    const inPreview = s.mode === 'preview';
    await page.keyboard.press('Control+s');
    await page.waitForTimeout(800);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    pass('preview mode', inPreview && (await snapshot()).mode === 'edit');
  }

  if (wants('present')) {
    if (layout === 'phone') {
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.waitForTimeout(500);
      await page.getByRole('menuitem', { name: 'Present' }).click();
    } else {
      await page.getByRole('button', { name: 'Present', exact: true }).click();
    }
    await page.waitForTimeout(3500);
    s = await snapshot();
    await shot('08-present');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(1500);
    await shot('08b-present-next');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    pass('present mode', s.mode === 'present' && (await snapshot()).mode === 'edit');
  }

  if (wants('export')) {
    if (layout === 'phone') {
      await page.getByRole('navigation', { name: 'Studio panels' }).getByRole('button', { name: 'Keep' }).click();
    } else {
      await page.getByRole('button', { name: /Keep & export/ }).click();
    }
    await page.waitForTimeout(6000);
    await shot('09-export');
    const download = page.waitForEvent('download', { timeout: 90000 });
    await page.getByRole('button', { name: /^Download PNG/ }).first().click();
    const file = await download.then((d) => d.suggestedFilename()).catch((e) => `none (${e.message})`);
    await page.waitForTimeout(1500);
    await shot('10-export-done');
    pass('make a keepsake', /\.png$/.test(file), file);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
  }

  if (wants('back')) {
    await page.goBack({ waitUntil: 'load', timeout: 30000 }).catch(() => null);
    await page.waitForTimeout(1500);
    pass('back skips /studio/new', !page.url().includes('/studio/new'), page.url());
  }

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) logs.push(`[layout] horizontal overflow of ${overflow}px`);
} catch (error) {
  logs.push(`[script] ${error.message.split('\n')[0]}`);
  await page.screenshot({ path: join(outDir, 'zz-failure.png') }).catch(() => {});
  process.exitCode = 1;
} finally {
  const failed = results.filter((r) => !r.ok).length;
  console.log(`${results.length - failed}/${results.length} passed`);
  console.log(logs.length ? logs.join('\n') : 'no console errors');
  if (hmr.length) console.log(`dev server events:\n  ${hmr.slice(0, 20).join('\n  ')}`);
  await browser.close();
}
