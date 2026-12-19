/*
 * Renderers for each image export target (§8.8). Each returns a canvas the
 * export owns (released after encoding); the caller guards the size and
 * encodes it. Garment renders run cooperatively (renderGarmentAsync), so a
 * large export yields to the browser, reports fine-grained progress and
 * stops promptly when cancelled.
 */
import { ARTBOARD } from '@/constants';
import { context2d, newCanvas, releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { countRenderSteps, prepareGarmentAssets, renderGarmentAsync } from '@/engine/garment';
import { getSourceAspect, loadSourceImage, peekSourceImage, sourceKey } from '@/engine/motif';
import { renderBorderStrip } from '@/engine/border';
import { computeTile, exportTile, isTilingRepeat, squareRepeatCounts } from '@/engine/pattern';
import { isMissingSource } from '@/engine/garment/assets.js';
import { reportError } from '@/utils/errors.js';
import { trimToContentSteps } from './trim.js';
import { runStepsCooperatively } from '@/engine/cooperative.js';

const VIEW_LABEL = { front: 'front', back: 'back' };
const VIEW_TITLE = { front: 'Front view', back: 'Back view' };
/** Transparent breathing room around a trimmed garment, garment units. */
export const GARMENT_PADDING = 24;

/** Layer flags of the garment-only target (no stage, no cast shadow). */
const GARMENT_LAYERS = Object.freeze({ stage: false, shadow: false });

/**
 * Progress steps a target reports, validation and encoding included (exportImage's total).
 * @param {object} req validated request
 */
export function countTargetSteps(req) {
  if (req.target !== 'canvas' && req.target !== 'garment') return 4;
  const layers = req.target === 'garment' ? GARMENT_LAYERS : undefined;
  const views = req.viewIds.reduce((sum, viewId) => sum + 1 + countRenderSteps(req.project, req.garment, viewId, { layers }), 0);
  return 2 + views + (req.target === 'garment' ? 1 : 0);
}

/**
 * Render the request's views side by side on one canvas.
 * @param {object} req  validated request
 * @param {{ resolvers: object, progress: ReturnType<import('./progress.js').createProgress>, transparent: boolean, layers?: object }} deps
 */
export async function renderViews(req, { resolvers, progress, transparent, layers }) {
  const width = Math.round(ARTBOARD.width * req.scale);
  const height = Math.round(ARTBOARD.height * req.scale);
  const canvas = newCanvas(width * req.viewIds.length, height);
  const ctx = context2d(canvas);
  let index = 0;
  try {
    for (const viewId of req.viewIds) {
      await progress.step(`Preparing the ${VIEW_LABEL[viewId]} view`);
      const assets = await prepareGarmentAssets(req.project, req.garment, viewId, { scale: req.scale, resolvers });
      progress.check();
      const view = req.viewIds.length === 1 ? canvas : newCanvas(width, height);
      try {
        await renderGarmentAsync(
          context2d(view),
          { project: req.project, garment: req.garment, viewId, scale: req.scale, assets, layers, transparent },
          { scheduler: progress.renderScheduler(VIEW_TITLE[viewId]) },
        );
        if (view !== canvas) ctx.drawImage(view, index * width, 0);
      } finally {
        if (view !== canvas) releaseCanvas(view);
      }
      index += 1;
    }
  } catch (error) {
    releaseCanvas(canvas);
    throw error;
  }
  return canvas;
}

export function renderCanvasTarget(req, deps) {
  return renderViews(req, { ...deps, transparent: req.transparent });
}

export async function renderGarmentTarget(req, deps) {
  const canvas = await renderViews(req, { ...deps, transparent: true, layers: GARMENT_LAYERS });
  try {
    await deps.progress.step('Trimming to the garment');
    return await runStepsCooperatively(trimToContentSteps(canvas, Math.round(GARMENT_PADDING * req.scale)), deps.progress.renderScheduler());
  } finally {
    releaseCanvas(canvas);
  }
}

/** Motif pixel size that matches how exportTile will draw the layer at `tilePixels`. */
function tileMotifPixels(layer, tilePixels, aspect) {
  if (!isTilingRepeat(layer.repeat)) return tilePixels;
  const tile = computeTile(layer, { aspect });
  const [nx, ny] = squareRepeatCounts(tile.width, tile.height);
  const extent = Math.max(nx * tile.width, ny * tile.height) || 1;
  return Math.ceil(((Number(layer.size) || 72) * tilePixels) / extent);
}

export async function renderPatternTileTarget(req, { resolvers, progress }) {
  await progress.step('Preparing the print');
  const aspect = getSourceAspect(req.layer.source, resolvers) || 1;
  const pixels = Math.min(4096, tileMotifPixels(req.layer, req.tilePixels, aspect));
  const image = await loadSourceImage(req.layer.source, req.layer.colors ?? {}, pixels, resolvers);
  await progress.step('Rendering the repeat tile');
  return exportTile(req.layer, { pixelSize: req.tilePixels, image, background: req.background });
}

export async function renderBorderTarget(req, { resolvers, progress }) {
  await progress.step('Preparing the border');
  const images = new Map();
  await Promise.all(
    req.style.layers
      .filter((layer) => layer?.source && layer.visible !== false)
      .map(async (layer) => {
        const aspect = getSourceAspect(layer.source, resolvers) || 1;
        const height = (layer.mode === 'strip' ? 1 : Number(layer.size) || 0.7) * req.style.width * req.scale;
        try {
          const image = await loadSourceImage(layer.source, layer.colors ?? {}, height * Math.max(1, aspect), resolvers);
          images.set(sourceKey(layer.source, layer.colors ?? {}), image);
        } catch (error) {
          // A layer whose upload no longer exists is left out; the band and other layers still export.
          if (!isMissingSource(error)) reportError(error, 'export: border layer image failed');
        }
      }),
  );
  await progress.step('Rendering the border');
  const getImage = (layer, pixelSize) =>
    peekSourceImage(layer.source, layer.colors ?? {}, pixelSize) ?? images.get(sourceKey(layer.source, layer.colors ?? {})) ?? null;
  return renderBorderStrip(req.style, { length: req.borderLength, scale: req.scale, getImage });
}

/** Pixel size of a motif export: a placed instance at its size × scale, or a source at its long side. */
export function motifExportSize(req, resolvers) {
  if (req.instance) {
    return {
      width: Math.max(1, Math.round((Number(req.instance.width) || 1) * req.scale)),
      height: Math.max(1, Math.round((Number(req.instance.height) || 1) * req.scale)),
    };
  }
  const aspect = getSourceAspect(req.source, resolvers) || 1;
  return aspect >= 1
    ? { width: req.pixelSize, height: Math.max(1, Math.round(req.pixelSize / aspect)) }
    : { width: Math.max(1, Math.round(req.pixelSize * aspect)), height: req.pixelSize };
}

export async function renderMotifTarget(req, { resolvers, progress }) {
  await progress.step('Preparing the motif');
  const { width, height } = motifExportSize(req, resolvers);
  const image = await loadSourceImage(req.source, req.colors, Math.max(width, height), resolvers);
  await progress.step('Rendering the motif');
  const canvas = newCanvas(width, height);
  const ctx = context2d(canvas);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(width / 2, height / 2);
  if (req.instance?.flipX || req.instance?.flipY) ctx.scale(req.instance.flipX ? -1 : 1, req.instance.flipY ? -1 : 1);
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  return canvas;
}

export const TARGET_RENDERERS = Object.freeze({
  canvas: renderCanvasTarget,
  garment: renderGarmentTarget,
  'pattern-tile': renderPatternTileTarget,
  border: renderBorderTarget,
  motif: renderMotifTarget,
});
