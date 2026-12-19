/*
 * Dev-only helpers for the engine-render lab views (not shipped). Projects are
 * built with the real model factories from each garment's defaults.
 */
import { ARTBOARD } from '@/constants';
import { createMotifInstance, createProject } from '@/model';
import { createResolvers } from '@/engine/motif';
import { compositeOverlays, drawMotifInstances, prepareGarmentAssets, renderEditorLayers, renderGarment } from '@/engine/garment';

export const labResolvers = createResolvers({ getAsset: () => null });

/** URL query of the lab page, read once. */
export function labParams() {
  return new URLSearchParams(window.location.search);
}

const number = (params, key, fallback) => {
  const value = Number(params.get(key));
  return params.has(key) && Number.isFinite(value) ? value : fallback;
};

/** Project from garment defaults, with realism / fabric / stage overrides from the query. */
export function labProject(garment, params = new URLSearchParams(), overrides = {}) {
  const project = createProject({ garmentId: garment.id });
  return {
    ...project,
    realism: {
      folds: number(params, 'folds', project.realism.folds),
      shadows: number(params, 'shadows', project.realism.shadows),
      sheen: number(params, 'sheen', project.realism.sheen),
    },
    fabric: {
      textureId: params.get('texture') ?? project.fabric.textureId,
      intensity: number(params, 'intensity', project.fabric.intensity),
    },
    stage: { ...project.stage, background: params.get('stage') ?? project.stage.background },
    ...overrides,
  };
}

/** Two placed motifs (one clipped to the garment with multiply, one free) to exercise the motif layer. */
export function withSampleMotifs(project, garment, viewId) {
  const region = garment.views[viewId].regions.at(-1);
  const options = { garment };
  const motifs = [
    createMotifInstance({ source: { kind: 'motif', motifId: 'ajrakh-eight-point-star' }, x: 600, y: 640, width: 260, height: 260, rotation: 12, clip: 'garment', blend: 'multiply', opacity: 0.9 }, options),
    createMotifInstance({ source: { kind: 'motif', motifId: 'kalamkari-lotus' }, x: 470, y: 980, width: 200, height: 200, rotation: -8, flipX: true, clip: region?.id ?? 'none' }, options),
    createMotifInstance({ source: { kind: 'motif', motifId: 'paisley-buta' }, x: 980, y: 300, width: 160, height: 160, clip: 'none', opacity: 0.8 }, options),
  ];
  return { ...project, motifs: { ...project.motifs, [viewId]: motifs } };
}

/**
 * Render a view into a canvas through renderGarment, timing a cold and a warm pass.
 * @returns {Promise<{ first: number, warm: number, assetsMs: number }>}
 */
export async function renderLab(canvas, { project, garment, viewId, scale, layers, transparent = false }) {
  canvas.width = Math.round(ARTBOARD.width * scale);
  canvas.height = Math.round(ARTBOARD.height * scale);
  const ctx = canvas.getContext('2d');
  const t0 = performance.now();
  const assets = await prepareGarmentAssets(project, garment, viewId, { scale, resolvers: labResolvers });
  // Canvas draws are queued for the GPU: reading one pixel waits for them, so timings are honest.
  const flush = () => ctx.getImageData(0, 0, 1, 1);
  const t1 = performance.now();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderGarment(ctx, { project, garment, viewId, scale, assets, layers, transparent });
  flush();
  const t2 = performance.now();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderGarment(ctx, { project, garment, viewId, scale, assets, layers, transparent });
  flush();
  const t3 = performance.now();
  // A realism change rebuilds the overlays (images and fold fields stay cached), as in a slider drag.
  const nudged = { ...project, realism: { ...project.realism, shadows: Math.min(1, project.realism.shadows + 0.01) } };
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderGarment(ctx, { project: nudged, garment, viewId, scale, assets, layers, transparent });
  flush();
  const t4 = performance.now();
  // Editing one printed region (a dye change) re-displaces only that piece.
  const printed = garment.views[viewId].regions.find((r) => project.regions[r.id]?.prints?.length);
  const edited = printed
    ? { ...project, regions: { ...project.regions, [printed.id]: { ...project.regions[printed.id], color: '#3b2f5c' } } }
    : project;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderGarment(ctx, { project: edited, garment, viewId, scale, assets, layers, transparent });
  flush();
  const t5 = performance.now();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderGarment(ctx, { project, garment, viewId, scale, assets, layers, transparent });
  return { assetsMs: t1 - t0, first: t2 - t1, warm: t3 - t2, rebuild: t4 - t3, edit: t5 - t4, failures: assets.failures.length };
}

/** Draw the editor stack exactly as Konva will: base → motifs → overlays (composite ops) → details. */
export function drawEditorStack(ctx, stack, { project, garment, viewId, scale, assets }) {
  ctx.drawImage(stack.base, 0, 0);
  drawMotifInstances(ctx, { project, view: garment.views[viewId], viewId, scale, assets });
  compositeOverlays(ctx, stack.overlay);
  if (stack.details) ctx.drawImage(stack.details, 0, 0);
}

/**
 * Render both ways and compare pixels.
 * @returns {Promise<{ a: HTMLCanvasElement, b: HTMLCanvasElement, diff: HTMLCanvasElement, max: number, changed: number, total: number }>}
 */
export async function compareEditorStack({ project, garment, viewId, scale }) {
  const width = Math.round(ARTBOARD.width * scale);
  const height = Math.round(ARTBOARD.height * scale);
  const make = () => Object.assign(document.createElement('canvas'), { width, height });
  const assets = await prepareGarmentAssets(project, garment, viewId, { scale, resolvers: labResolvers });
  const a = make();
  const b = make();
  renderGarment(a.getContext('2d'), { project, garment, viewId, scale, assets });
  const stack = renderEditorLayers(project, garment, viewId, { scale, assets });
  drawEditorStack(b.getContext('2d'), stack, { project, garment, viewId, scale, assets });
  const da = a.getContext('2d').getImageData(0, 0, width, height).data;
  const db = b.getContext('2d').getImageData(0, 0, width, height).data;
  const diff = make();
  const dctx = diff.getContext('2d');
  const out = dctx.createImageData(width, height);
  let max = 0;
  let changed = 0;
  for (let i = 0; i < da.length; i += 4) {
    const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]), Math.abs(da[i + 3] - db[i + 3]));
    if (d > max) max = d;
    if (d > 0) changed += 1;
    const v = Math.min(255, d * 32);
    out.data[i] = v;
    out.data[i + 1] = v * 0.4;
    out.data[i + 2] = v * 0.4;
    out.data[i + 3] = 255;
  }
  dctx.putImageData(out, 0, 0);
  return { a, b, diff, max, changed, total: width * height };
}
