/*
 * prepareGarmentAssets: decodes every image a view needs before a synchronous
 * render (ARCHITECTURE §8.7). Failures do not abort the render: they are
 * returned in `failures` so the caller can tell people what is missing.
 */
import { getSourceAspect, loadSourceImage, peekSourceImage, sourceKey } from '@/engine/motif';
import { reportError } from '@/utils/errors.js';
import { borderStyleOf, getView, visiblePrints, visibleRegions } from './projectView.js';

/**
 * @typedef {object} GarmentAssets
 * @property {string} viewId
 * @property {number} scale
 * @property {Map<string, CanvasImageSource>} images   sourceKey → largest decoded image
 * @property {Array<{ key: string, source: object, error: unknown }>} failures
 */

const MIN_PIXELS = 32;

/** Long side, in device px, at which an image of `aspect` drawn `height` px tall is shown. */
const longSide = (height, aspect) => Math.max(MIN_PIXELS, Math.ceil(height * Math.max(1, aspect)));

/**
 * Every image a render of one view needs, deduplicated (largest pixel size per source + colours).
 * Pure apart from aspect lookups through `resolvers`.
 * @returns {Array<{ key: string, source: object, colors: object, pixelSize: number }>}
 */
export function collectImageRequests(project, garment, viewId, { scale, resolvers, includeMotifs = true }) {
  const view = getView(garment, viewId);
  const requests = new Map();
  const add = (source, colors, pixelSize) => {
    if (!source || typeof source !== 'object') return;
    const key = sourceKey(source, colors ?? {});
    const previous = requests.get(key);
    if (!previous || previous.pixelSize < pixelSize) requests.set(key, { key, source, colors: colors ?? {}, pixelSize });
  };
  const aspectOf = (source) => {
    const aspect = getSourceAspect(source, resolvers);
    return Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  };

  for (const { style } of visibleRegions(project, view)) {
    for (const layer of visiblePrints(style)) {
      add(layer.source, layer.colors, longSide((Number(layer.size) || 72) * scale, 1));
    }
  }

  const slots = new Set(view.borders.map((entry) => entry.id));
  for (const slotId of slots) {
    const style = borderStyleOf(project, slotId);
    if (!style?.visible || style.opacity <= 0) continue;
    for (const layer of style.layers) {
      if (!layer || layer.visible === false || !layer.source) continue;
      const band = style.width * scale;
      const height = layer.mode === 'strip' ? band : band * (Number(layer.size) || 0.7);
      add(layer.source, layer.colors, longSide(height, aspectOf(layer.source)));
    }
  }

  if (includeMotifs) {
    for (const instance of project?.motifs?.[viewId] ?? []) {
      if (!instance || instance.visible === false || !instance.source) continue;
      const size = Math.max(Number(instance.width) || 0, Number(instance.height) || 0);
      add(instance.source, instance.colors, longSide(size * scale, 1));
    }
  }
  return [...requests.values()];
}

/**
 * Load all images for a view at a render scale.
 * @param {object} project
 * @param {object} garment GarmentDef
 * @param {'front'|'back'} viewId
 * @param {{ scale: number, resolvers: object, includeMotifs?: boolean }} options
 * @returns {Promise<GarmentAssets>}
 */
export async function prepareGarmentAssets(project, garment, viewId, { scale, resolvers, includeMotifs = true } = {}) {
  const s = Number(scale) > 0 ? Number(scale) : 1;
  const requests = collectImageRequests(project, garment, viewId, { scale: s, resolvers, includeMotifs });
  const results = await Promise.allSettled(
    requests.map((request) => loadSourceImage(request.source, request.colors, request.pixelSize, resolvers)),
  );
  const images = new Map();
  const failures = [];
  results.forEach((result, index) => {
    const request = requests[index];
    if (result.status === 'fulfilled') images.set(request.key, result.value);
    else {
      failures.push({ key: request.key, source: request.source, error: result.reason, missing: isMissingSource(result.reason) });
      // Designs outlive their uploads: a missing source is expected and is simply not drawn.
      if (!isMissingSource(result.reason)) reportError(result.reason, `render: image for ${request.key} failed`);
    }
  });
  return { viewId, scale: s, images, failures };
}

/**
 * True for the error loadSourceImage gives when a source no longer resolves (a deleted upload or an
 * unknown library motif): renders skip such layers quietly.
 * @param {unknown} error
 */
export function isMissingSource(error) {
  return Boolean(error) && typeof error === 'object' && error.code === 'engine/source-missing';
}

/**
 * Like loadSourceImage, but resolves to null instead of rejecting when the source no longer exists
 * (other failures are reported and also give null), for paths that draw what they can.
 * @returns {Promise<CanvasImageSource|null>}
 */
export async function loadSourceImageOrNull(source, colors, pixelSize, resolvers, context = 'render') {
  try {
    return await loadSourceImage(source, colors ?? {}, pixelSize, resolvers);
  } catch (error) {
    if (!isMissingSource(error)) reportError(error, `${context}: image failed`);
    return null;
  }
}

/**
 * Image for a source at a draw size: the shared decode cache first (best bucket), then the
 * images this render prepared. Null when it was never loaded.
 */
export function getAssetImage(assets, source, colors, pixelSize) {
  if (!source) return null;
  return peekSourceImage(source, colors ?? {}, pixelSize) ?? assets?.images?.get(sourceKey(source, colors ?? {})) ?? null;
}

/** `getImage(layer, pixelSize)` callback for engine/border. */
export function borderImageGetter(assets) {
  return (layer, pixelSize) => getAssetImage(assets, layer?.source, layer?.colors, pixelSize);
}
