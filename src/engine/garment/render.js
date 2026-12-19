/*
 * renderGarment / renderEditorLayers (ARCHITECTURE §8.7).
 *
 * Composite order: stage → cast shadow → per region base colour × opacity →
 * prints (displaced by the fold field) → borders cut to their regions →
 * placed motifs (clip per instance) → shade (multiply) → light & sheen
 * (screen) → fabric texture (soft-light, cut to the cloth) → seams, details
 * and outline. renderEditorLayers returns the same pieces separately, so
 * base → motif nodes → overlays → details reproduces renderGarment exactly.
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

/** Largest render scale the compositor accepts (export scale 4 is well inside it). */
export const MAX_RENDER_SCALE = 10;
/**
 * Above this scale (exports) full-size intermediate canvases are built for one render and not kept:
 * a 4× set of overlays alone is several hundred megabytes.
 */
export const MAX_CACHED_SCALE = 2.5;

/**
 * Everything one render needs, resolved once (validated inputs, fields, masks).
 * @returns {object} frame
 */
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

/**
 * Render a garment view into ctx, whose canvas is ARTBOARD × scale.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ project: object, garment: object, viewId: 'front'|'back', scale: number,
 *   assets: import('./assets.js').GarmentAssets, layers?: Partial<Record<string, boolean>>, transparent?: boolean }} options
 *   layers: { stage, shadow, base, prints, borders, motifs, shading, texture, details }, all default true
 */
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
