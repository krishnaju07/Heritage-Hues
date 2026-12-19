/*
 * BASELINE (QA only): src/engine/garment/render.js as it was before engine-fixes, wired to the
 * baseline copies of its modules so scripts/qa/engine-fixes/ab-render.mjs can render old and new
 * side by side on the same assets.
 */
import { ARTBOARD, VIEWS } from '@/constants';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { getFoldField } from '@/engine/fabric/foldField.js';
import { resolveTextureParams } from '@/engine/fabric/texture.js';
import { AppError } from '@/utils/errors.js';
import { paintBaseLayer } from './baseLayer.js';
import { getDetailsLayer } from './details.js';
import { normalizeLayers, OVERLAY_COMPOSITES } from './layers.js';
import { drawMotifInstances } from './motifs.js';
import { getOverlayLayers } from './overlays.js';
import { fabricOf, getView, realismOf } from './projectView.js';
import { getCoverageMask, resolveStageColor } from './stage.js';

export const MAX_RENDER_SCALE = 10;
export const MAX_CACHED_SCALE = 2.5;

export function createRenderFrame({ project, garment, viewId, scale, assets, layers, transparent = false }) {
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
  });
}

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

export function renderGarment(ctx, options) {
  const frame = createRenderFrame(options);
  const { layers } = frame;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  paintBaseLayer(ctx, frame);
  if (layers.motifs) drawMotifInstances(ctx, frame);
  if (layers.shading || layers.texture) compositeOverlays(ctx, getOverlayLayers(frame), layers);
  if (layers.details) ctx.drawImage(getDetailsLayer(frame), 0, 0);
  ctx.restore();
}

export function renderEditorLayers(project, garment, viewId, { scale, assets, layers, transparent = false } = {}) {
  const frame = createRenderFrame({ project, garment, viewId, scale, assets, layers, transparent });
  const base = newCanvas(frame.width, frame.height);
  paintBaseLayer(context2d(base), frame);
  const wantsOverlay = frame.layers.shading || frame.layers.texture;
  const overlays = wantsOverlay ? getOverlayLayers(frame) : null;
  return {
    base,
    overlay: {
      shade: frame.layers.shading ? (overlays?.shade ?? null) : null,
      light: frame.layers.shading ? (overlays?.light ?? null) : null,
      texture: frame.layers.texture ? (overlays?.texture ?? null) : null,
    },
    details: frame.layers.details ? getDetailsLayer(frame) : null,
    composites: OVERLAY_COMPOSITES,
    width: frame.width,
    height: frame.height,
    scale: frame.scale,
  };
}

// QA hooks: reset the baseline's own pools and caches so A/B renders start from the same state.
export { releaseScratch } from './scratch.js';
export { clearPieceCache } from './pieceCache.js';
