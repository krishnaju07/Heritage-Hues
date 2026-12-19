import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { sourceKey } from '@/engine/motif';
import { buildBorderGeometry } from '@/engine/border';
import { fixtureGarment, fixtureProject, MOTIF_SOURCE, motifImage, PRINT_SOURCE, printImage } from './garment.fixture.js';
import { createMockCanvas, installMockCanvas } from './mockCanvas.fixture.js';

vi.mock('@/engine/pattern', async (importOriginal) => ({
  ...(await importOriginal()),
  paintPrintLayer: (ctx, { bounds }) => ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height),
}));

vi.mock('@/assets/textures', () => ({
  getTexture: (id) => ({
    id,
    params: { weave: 'plain', pitch: 3, slub: 0.2, noise: 0.3, contrast: 0.5, sheen: { strength: 0, angle: 0, width: 0.4 }, sheer: false },
  }),
}));

const { renderGarment, renderGarmentAsync, renderEditorLayers, countRenderSteps, RENDER_UNITS } = await import('./render.js');
const { prewarm } = await import('./prewarm.js');
const { getBorderGeometry } = await import('./borderGeometry.js');
const { clearPieceCache } = await import('./pieceCache.js');
const { clearWarmth } = await import('./warmth.js');
const { createScratchPool } = await import('./scratch.js');

let mock;
beforeAll(() => {
  mock = installMockCanvas();
});
afterAll(() => mock.restore());
beforeEach(() => {
  clearPieceCache();
  clearWarmth();
});

const assetsAt = (scale) => ({
  viewId: 'front',
  scale,
  images: new Map([
    [sourceKey(PRINT_SOURCE, {}), printImage],
    [sourceKey(MOTIF_SOURCE, {}), motifImage],
  ]),
  failures: [],
});

/** Draw calls on a target canvas, with canvases reduced to their size (fresh ones differ by identity). */
function calls(canvas) {
  return canvas.context.calls.map(({ name, args, op, alpha }) => ({
    name,
    op,
    alpha,
    args: args.map((a) => (a && typeof a === 'object' ? `${a.label ?? 'canvas'}` : a)),
  }));
}

const target = (scale) => createMockCanvas(Math.round(1200 * scale), Math.round(1500 * scale));
const options = (scale, extra = {}) => ({ project: fixtureProject(), garment: fixtureGarment, viewId: 'front', scale, assets: assetsAt(scale), ...extra });

describe('renderGarmentAsync', () => {
  for (const scale of [0.5, 3]) {
    it(`draws exactly what renderGarment draws (scale ${scale})`, async () => {
      const a = target(scale);
      renderGarment(a.getContext(), options(scale));
      clearPieceCache();
      const b = target(scale);
      await renderGarmentAsync(b.getContext(), options(scale));
      expect(calls(b)).toEqual(calls(a));
    });
  }

  it('reports countRenderSteps units, in composite order', async () => {
    const steps = [];
    await renderGarmentAsync(target(0.5).getContext(), options(0.5), { onStep: (label) => steps.push(label) });
    expect(steps).toHaveLength(countRenderSteps(fixtureProject(), fixtureGarment, 'front'));
    expect(steps).toEqual([
      RENDER_UNITS.frame,
      'Lighting the stage',
      'Printing the body',
      'Dyeing the sleeve',
      'Laying the hem border',
      RENDER_UNITS.motifs,
      RENDER_UNITS.shading,
      RENDER_UNITS.texture,
      RENDER_UNITS.details,
    ]);
  });

  it('counts fewer units when layers are off and hidden pieces are skipped', () => {
    const project = fixtureProject();
    project.regions.sleeve = { ...project.regions.sleeve, visible: false };
    expect(countRenderSteps(project, fixtureGarment, 'front')).toBe(8);
    expect(countRenderSteps(fixtureProject(), fixtureGarment, 'front', { layers: { borders: false, base: false, prints: false } })).toBe(6);
  });

  it('rejects with export/aborted mid-render and draws nothing more', async () => {
    const controller = new AbortController();
    const canvas = target(0.5);
    const steps = [];
    const onStep = (label) => {
      steps.push(label);
      if (label === 'Printing the body') controller.abort();
    };
    await expect(renderGarmentAsync(canvas.getContext(), options(0.5), { signal: controller.signal, onStep })).rejects.toMatchObject({ code: 'export/aborted' });
    expect(steps.at(-1)).toBe('Printing the body');
    expect(canvas.context.calls.some((c) => c.op === 'soft-light')).toBe(false);
  });

  it('frees the uncached overlays and details of a large render once drawn', async () => {
    const canvas = target(3);
    await renderGarmentAsync(canvas.getContext(), options(3));
    const overlays = canvas.context.calls.filter((c) => c.name === 'drawImage' && ['multiply', 'screen', 'soft-light'].includes(c.op) && c.args[0] !== motifImage);
    expect(overlays.map((c) => c.op)).toEqual(['multiply', 'screen', 'soft-light']);
    expect(overlays.every((c) => c.args[0].width === 1 && c.args[0].height === 1)).toBe(true);
    const details = canvas.context.calls.at(-1);
    expect(details.args[0].width).toBe(1);
  });

  it('keeps cached overlays (editor scales) intact', async () => {
    const canvas = target(0.5);
    await renderGarmentAsync(canvas.getContext(), options(0.5));
    const shade = canvas.context.calls.find((c) => c.name === 'drawImage' && c.op === 'multiply' && c.args[0] !== motifImage);
    expect(shade.args[0].width).toBe(600);
  });
});

describe('createScratchPool', () => {
  it('gives every pool canvases of its own', () => {
    const a = createScratchPool();
    const b = createScratchPool();
    expect(a.acquire('region', 10, 10).canvas).not.toBe(b.acquire('region', 10, 10).canvas);
    expect(a.acquire('region', 8, 8).canvas).toBe(a.acquire('region', 10, 10).canvas);
    const big = a.acquire('region', 3000, 3000);
    expect(big.oneOff).toBe(true);
  });
});

describe('prewarm', () => {
  it('fills the editor caches so the next renderEditorLayers at that scale only builds its base', async () => {
    const project = fixtureProject();
    const assets = assetsAt(0.5);
    await expect(prewarm(project, fixtureGarment, 'front', { scale: 0.5, assets, budgetMs: 1 })).resolves.toMatchObject({ warmed: true });
    const before = mock.canvases.length;
    renderEditorLayers(project, fixtureGarment, 'front', { scale: 0.5, assets });
    expect(mock.canvases.length - before).toBe(1);
  });

  it('is a cheap no-op when the view is already warm, and refuses uncached scales', async () => {
    const project = fixtureProject();
    const assets = assetsAt(0.5);
    renderEditorLayers(project, fixtureGarment, 'front', { scale: 0.5, assets });
    await expect(prewarm(project, fixtureGarment, 'front', { scale: 0.5, assets })).resolves.toMatchObject({ warmed: false, reason: 'already-warm' });
    await expect(prewarm(project, fixtureGarment, 'front', { scale: 3, assets })).resolves.toMatchObject({ warmed: false, reason: 'uncached-scale' });
  });

  it('can be cancelled', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(prewarm(fixtureProject(), fixtureGarment, 'front', { scale: 0.4, assets: assetsAt(0.4), signal: controller.signal })).rejects.toMatchObject({ code: 'export/aborted' });
  });
});

describe('getBorderGeometry', () => {
  it('resolves a slot against the project: the band the compositor paints and its visible clip', () => {
    const geometry = getBorderGeometry(fixtureGarment, 'front', fixtureProject(), 'hem');
    const entry = fixtureGarment.views.front.borders[0];
    expect(geometry.width).toBe(30);
    expect(geometry.bandPath).toBe(buildBorderGeometry(entry, 30).bandPath);
    expect(geometry.segments).toHaveLength(1);
    expect(geometry.segments[0].bandPath.startsWith('M')).toBe(true);
    expect(geometry.bounds.y).toBeCloseTo(655, 6);
    expect(geometry.bounds.height).toBeCloseTo(30, 6);
    expect(geometry.clipRegionIds).toEqual(['body']);
    expect(geometry.clipPaths).toEqual([fixtureGarment.views.front.regions[0].path]);
    expect(geometry.visible).toBe(true);
  });

  it('reports hidden clips, honours a width override and returns null for slots not on the view', () => {
    const project = fixtureProject();
    project.regions.body = { ...project.regions.body, visible: false };
    const hidden = getBorderGeometry(fixtureGarment, 'front', project, 'hem', { width: 50 });
    expect(hidden.visible).toBe(false);
    expect(hidden.clipRegionIds).toEqual([]);
    expect(hidden.width).toBe(50);
    expect(getBorderGeometry(fixtureGarment, 'back', fixtureProject(), 'hem')).toBeNull();
    expect(getBorderGeometry(fixtureGarment, 'front', fixtureProject(), 'nope')).toBeNull();
  });
});
