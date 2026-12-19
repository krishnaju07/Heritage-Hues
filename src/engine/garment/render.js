/*
 * renderGarment / renderEditorLayers (ARCHITECTURE §8.7).
 *
 * Composite order: stage → cast shadow → per region base colour × opacity →
 * prints (displaced by the fold field) → borders cut to their regions →
 * placed motifs (clip per instance) → shade (multiply) → light & sheen
 * (screen) → fabric texture (soft-light, cut to the cloth) → seams, details
 * and outline. renderEditorLayers returns the same pieces separately, so
 * base → motif nodes → overlays → details reproduces renderGarment exactly.
 *
 * Every render is a step generator (engine/cooperative.js). renderGarment and
 * renderEditorLayers drain it synchronously; renderGarmentAsync and
 * renderEditorLayersAsync drain it cooperatively (yielding to the browser,
 * honouring an AbortSignal, reporting progress units). Same code, same pixels.
 */
import { ARTBOARD, VIEWS } from '@/constants';
import { createScheduler, runSteps, runStepsCooperatively } from '@/engine/cooperative.js';
import { context2d, newCanvas, releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { getFoldField } from '@/engine/fabric/foldField.js';
import { resolveTextureParams } from '@/engine/fabric/texture.js';
import { AppError } from '@/utils/errors.js';
import { baseLayerSteps, countBaseLayerUnits } from './baseLayer.js';
import { detailsLayerSteps } from './details.js';
import { normalizeLayers, OVERLAY_COMPOSITES } from './layers.js';
import { motifInstanceSteps } from './motifs.js';
import { overlayCanvasSteps, overlayLayerSteps, planOverlays } from './overlays.js';
import { fabricOf, getView, realismOf } from './projectView.js';
import { createScratchPool } from './scratch.js';
import { getCoverageMask, resolveStageColor } from './stage.js';
import { markWarm, warmKey } from './warmth.js';

/** Largest render scale the compositor accepts (export scale 4 is well inside it). */
export const MAX_RENDER_SCALE = 10;
/**
 * Above this scale (exports) full-size intermediate canvases are built for one render and not kept:
 * a 4× set of overlays alone is several hundred megabytes. Such renders also build, draw and free
 * the overlays one at a time.
 */
export const MAX_CACHED_SCALE = 2.5;

/** Progress units of a render besides the base layer's, in order. */
export const RENDER_UNITS = Object.freeze({
  frame: 'Laying out the folds',
  motifs: 'Placing the motifs',
  shading: 'Shading the folds',
  texture: 'Weaving the texture',
  details: 'Stitching the details',
});

/** Step generator of createRenderFrame: a tick between the fold field and the coverage mask. */
function* frameSteps({ project, garment, viewId, scale, assets, layers, transparent = false, scratch = null }) {
  if (!project || typeof project !== 'object') throw new AppError('render/invalid-project', 'This design could not be read.');
  if (!garment || typeof garment !== 'object') throw new AppError('render/unknown-garment', 'This garment is not available.');
  if (!VIEWS.includes(viewId)) throw new AppError('render/unknown-view', 'This garment view is not available.');
  const s = Number(scale);
  if (!Number.isFinite(s) || s <= 0 || s > MAX_RENDER_SCALE) {
    throw new AppError('render/invalid-scale', 'This render size is not supported.');
  }
  const view = getView(garment, viewId);
  const width = Math.round(ARTBOARD.width * s);
  const height = Math.round(ARTBOARD.height * s);
  const flags = normalizeLayers(layers);
  const realism = realismOf(project);
  const fabric = fabricOf(project);
  const texture = { params: resolveTextureParams(fabric.textureId) };
  const wantsField = (realism.folds > 0 || realism.sheen > 0) && (view.folds?.length ?? 0) > 0;
  const field = wantsField ? getFoldField(garment.id, viewId, view, { width, height, scale: s }) : null;
  yield null;
  const cacheable = s <= MAX_CACHED_SCALE;
  return Object.freeze({
    cacheable,
    project,
    garment,
    view,
    viewId,
    scale: s,
    width,
    height,
    assets,
    layers: flags,
    realism,
    fabric,
    texture,
    field,
    folds: field && !field.empty ? realism.folds : 0,
    sheer: texture.params.sheer,
    stageColor: resolveStageColor(project, transparent),
    coverage: getCoverageMask(project, view, { scale: s, width, height, sheer: texture.params.sheer, cache: cacheable }),
    scratch,
  });
}

/**
 * Everything one render needs, resolved once (validated inputs, fields, masks).
 * @returns {object} frame
 */
export function createRenderFrame(options) {
  return runSteps(frameSteps(options));
}

/**
 * Draw overlay canvases with their composite operations (honours the shading / texture flags).
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ shade?: object|null, light?: object|null, texture?: object|null } | null} overlays
 * @param {Record<string, boolean>} [layers]
 */
export function compositeOverlays(ctx, overlays, layers = normalizeLayers()) {
  if (!overlays) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  for (const { name, operation, flag } of OVERLAY_COMPOSITES) {
    const canvas = overlays[name];
    if (!canvas || layers[flag] === false) continue;
    ctx.globalCompositeOperation = operation;
    ctx.drawImage(canvas, 0, 0);
  }
  ctx.restore();
}

/** One overlay with its composite operation (the same state compositeOverlays draws with). */
function compositeOverlay(ctx, canvas, operation) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = operation;
  ctx.drawImage(canvas, 0, 0);
  ctx.restore();
}

/**
 * Uncached frames (exports above MAX_CACHED_SCALE): build each overlay, draw it, free it, so only one
 * full-size overlay exists at a time. Pixels match compositeOverlays(getOverlayLayers(frame)).
 */
function* streamedOverlaySteps(ctx, frame) {
  const { layers } = frame;
  const plan = planOverlays(frame);
  for (const { name, operation, flag } of OVERLAY_COMPOSITES) {
    if (layers[flag] !== false) {
      const canvas = yield* overlayCanvasSteps(frame, name, plan);
      if (canvas) {
        compositeOverlay(ctx, canvas, operation);
        releaseCanvas(canvas);
      }
    }
    if (name === 'light') yield RENDER_UNITS.shading;
    if (name === 'texture') yield RENDER_UNITS.texture;
  }
}

/** Step generator of renderGarment. */
function* garmentSteps(ctx, options) {
  const frame = yield* frameSteps(options);
  yield RENDER_UNITS.frame;
  const { layers } = frame;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  yield* baseLayerSteps(ctx, frame);
  if (layers.motifs) yield* motifInstanceSteps(ctx, frame);
  yield RENDER_UNITS.motifs;
  if ((layers.shading || layers.texture) && !frame.cacheable) {
    yield* streamedOverlaySteps(ctx, frame);
  } else {
    if (layers.shading || layers.texture) compositeOverlays(ctx, yield* overlayLayerSteps(frame), layers);
    yield RENDER_UNITS.shading;
    yield RENDER_UNITS.texture;
  }
  if (layers.details) {
    const details = yield* detailsLayerSteps(frame);
    ctx.drawImage(details, 0, 0);
    if (!frame.cacheable) releaseCanvas(details);
  }
  yield RENDER_UNITS.details;
  ctx.restore();
  // An uncached coverage mask belongs to this render alone.
  if (!frame.cacheable && frame.coverage) releaseCanvas(frame.coverage);
}

/**
 * Render a garment view into ctx, whose canvas is ARTBOARD × scale.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ project: object, garment: object, viewId: 'front'|'back', scale: number,
 *   assets: import('./assets.js').GarmentAssets, layers?: Partial<Record<string, boolean>>, transparent?: boolean }} options
 *   layers: { stage, shadow, base, prints, borders, motifs, shading, texture, details }, all default true
 */
export function renderGarment(ctx, options) {
  runSteps(garmentSteps(ctx, { ...options, scratch: null }));
}

/**
 * Progress units a render of one view reports (renderGarmentAsync's onStep calls), known up front so
 * a progress bar can show `step / total`.
 * @param {object} project
 * @param {object} garment
 * @param {'front'|'back'} viewId
 * @param {{ layers?: Partial<Record<string, boolean>> }} [options]
 */
export function countRenderSteps(project, garment, viewId, { layers } = {}) {
  const view = getView(garment, viewId);
  return 1 + countBaseLayerUnits({ project, view, layers: normalizeLayers(layers) }) + 4;
}

/**
 * Cooperative renderGarment: identical pixels, but the main thread is handed back to the browser
 * about every 40 ms, the signal is checked at every safe point (rejects with AppError
 * 'export/aborted'), and `onStep(label)` is called once per progress unit (countRenderSteps of them).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} options  as renderGarment
 * @param {{ signal?: AbortSignal, onStep?: (label: string) => void, scheduler?: import('@/engine/cooperative.js').Scheduler }} [cooperation]
 *        scheduler: share one scheduler across several renders (its onStep wins)
 * @returns {Promise<void>}
 */
export async function renderGarmentAsync(ctx, options, { signal, onStep, scheduler } = {}) {
  const pool = createScratchPool();
  try {
    await runStepsCooperatively(garmentSteps(ctx, { ...options, scratch: pool }), scheduler ?? createScheduler({ signal, onStep }));
  } finally {
    pool.release();
  }
}

/** Step generator of renderEditorLayers. */
function* editorLayerSteps(project, garment, viewId, { scale, assets, layers, transparent = false, scratch = null } = {}) {
  const frame = yield* frameSteps({ project, garment, viewId, scale, assets, layers, transparent, scratch });
  const base = newCanvas(frame.width, frame.height);
  yield* baseLayerSteps(context2d(base), frame);
  const wantsOverlay = frame.layers.shading || frame.layers.texture;
  const overlays = wantsOverlay ? yield* overlayLayerSteps(frame) : null;
  const details = frame.layers.details ? yield* detailsLayerSteps(frame) : null;
  return {
    base,
    overlay: {
      shade: frame.layers.shading ? (overlays?.shade ?? null) : null,
      light: frame.layers.shading ? (overlays?.light ?? null) : null,
      texture: frame.layers.texture ? (overlays?.texture ?? null) : null,
    },
    details,
    composites: OVERLAY_COMPOSITES,
    width: frame.width,
    height: frame.height,
    scale: frame.scale,
  };
}

/**
 * The live editor stack: base (stage … borders, no motifs), the three overlay canvases with their
 * composite operations, and details. Konva draws base → motif nodes → overlay.shade (multiply) →
 * overlay.light (screen) → overlay.texture (soft-light) → details. Overlay entries are null when
 * the effect is off. Overlays and details are cached: never mutate them.
 *
 * @param {object} project
 * @param {object} garment
 * @param {'front'|'back'} viewId
 * @param {{ scale: number, assets: object, layers?: object, transparent?: boolean }} options
 * @returns {{ base: object, overlay: { shade: object|null, light: object|null, texture: object|null },
 *   details: object|null, composites: typeof OVERLAY_COMPOSITES, width: number, height: number, scale: number }}
 */
export function renderEditorLayers(project, garment, viewId, options = {}) {
  const stack = runSteps(editorLayerSteps(project, garment, viewId, { ...options, scratch: null }));
  if (stack.scale <= MAX_CACHED_SCALE) markWarm(warmKey(project, garment, viewId, options));
  return stack;
}

/**
 * Cooperative renderEditorLayers (same result; yields to the browser between steps and rejects with
 * AppError 'export/aborted' when the signal fires).
 * @returns {Promise<ReturnType<typeof renderEditorLayers>>}
 */
export async function renderEditorLayersAsync(project, garment, viewId, options = {}, { signal, scheduler, budgetMs } = {}) {
  const pool = createScratchPool();
  try {
    const stack = await runStepsCooperatively(
      editorLayerSteps(project, garment, viewId, { ...options, scratch: pool }),
      scheduler ?? createScheduler({ signal, budgetMs }),
    );
    if (stack.scale <= MAX_CACHED_SCALE) markWarm(warmKey(project, garment, viewId, options));
    return stack;
  } finally {
    pool.release();
  }
}
