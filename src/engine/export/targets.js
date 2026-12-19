/*
 * Renderers for each image export target (§8.8). Each returns a canvas; the
 * caller guards the size and encodes it.
 */
import { ARTBOARD } from '@/constants';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { prepareGarmentAssets, renderGarment } from '@/engine/garment';
import { getSourceAspect, loadSourceImage, peekSourceImage, sourceKey } from '@/engine/motif';
import { renderBorderStrip } from '@/engine/border';
import { computeTile, exportTile, isTilingRepeat, squareRepeatCounts } from '@/engine/pattern';
import { trimToContent } from './trim.js';

const VIEW_LABEL = { front: 'front', back: 'back' };
/** Transparent breathing room around a trimmed garment, garment units. */
export const GARMENT_PADDING = 24;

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
  for (const viewId of req.viewIds) {
    progress.advance(`Preparing the ${VIEW_LABEL[viewId]} view`);
    const assets = await prepareGarmentAssets(req.project, req.garment, viewId, { scale: req.scale, resolvers });
    progress.advance(`Rendering the ${VIEW_LABEL[viewId]} view`);
    const view = req.viewIds.length === 1 ? canvas : newCanvas(width, height);
    renderGarment(context2d(view), { project: req.project, garment: req.garment, viewId, scale: req.scale, assets, layers, transparent });
    if (view !== canvas) ctx.drawImage(view, index * width, 0);
    index += 1;
  }
  return canvas;
}

export function renderCanvasTarget(req, deps) {
  return renderViews(req, { ...deps, transparent: req.transparent });
}

export async function renderGarmentTarget(req, deps) {
  const canvas = await renderViews(req, { ...deps, transparent: true, layers: { stage: false, shadow: false } });
  return trimToContent(canvas, Math.round(GARMENT_PADDING * req.scale));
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
  progress.advance('Preparing the print');
  const aspect = getSourceAspect(req.layer.source, resolvers) || 1;
  const pixels = Math.min(4096, tileMotifPixels(req.layer, req.tilePixels, aspect));
  const image = await loadSourceImage(req.layer.source, req.layer.colors ?? {}, pixels, resolvers);
  progress.advance('Rendering the repeat tile');
  return exportTile(req.layer, { pixelSize: req.tilePixels, image, background: req.background });
}

export async function renderBorderTarget(req, { resolvers, progress }) {
  progress.advance('Preparing the border');
  const images = new Map();
  await Promise.all(
    req.style.layers
      .filter((layer) => layer?.source && layer.visible !== false)
      .map(async (layer) => {
        const aspect = getSourceAspect(layer.source, resolvers) || 1;
        const height = (layer.mode === 'strip' ? 1 : Number(layer.size) || 0.7) * req.style.width * req.scale;
        const image = await loadSourceImage(layer.source, layer.colors ?? {}, height * Math.max(1, aspect), resolvers);
        images.set(sourceKey(layer.source, layer.colors ?? {}), image);
      }),
  );
  progress.advance('Rendering the border');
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
  progress.advance('Preparing the motif');
  const { width, height } = motifExportSize(req, resolvers);
  const image = await loadSourceImage(req.source, req.colors, Math.max(width, height), resolvers);
  progress.advance('Rendering the motif');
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
