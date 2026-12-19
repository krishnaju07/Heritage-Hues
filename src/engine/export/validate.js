/*
 * Export request validation and the pixel-size guard (ARCHITECTURE §8.8).
 * Requests come from the Export Studio UI; everything is checked before any
 * canvas is allocated, and the size guard runs on the exact output size.
 */
import { ARTBOARD, CAPS, LIMITS, VIEWS } from '@/constants';
import { AppError } from '@/utils/errors.js';
import { clamp } from '@/utils/math.js';

export const IMAGE_TARGETS = Object.freeze(['canvas', 'garment', 'pattern-tile', 'border', 'motif']);
export const BORDER_LENGTH = Object.freeze({ min: 100, max: 6000, default: ARTBOARD.width });
export const MOTIF_PIXELS = Object.freeze({ min: 32, max: 6000, default: 1024 });

const invalid = (message) => new AppError('export/invalid-request', message);

/** Every view of a garment, in order, that a request covers. */
function viewIdsOf(viewId, garment) {
  if (viewId === 'both') return VIEWS.filter((id) => garment.views?.[id]);
  if (VIEWS.includes(viewId) && garment.views?.[viewId]) return [viewId];
  throw invalid('Choose the front view, the back view or both.');
}

function findInstance(project, viewIds, instanceId) {
  for (const id of viewIds) {
    const instance = (project.motifs?.[id] ?? []).find((m) => m?.id === instanceId);
    if (instance) return { instance, viewId: id };
  }
  return null;
}

/**
 * Validate and normalise an export request.
 * @param {object} request  §8.8 request (target, project, garment, viewId, scale, transparent, …)
 * @returns {object} normalised request with `viewIds` and target-specific fields resolved
 */
export function validateExportRequest(request) {
  if (!request || typeof request !== 'object') throw invalid('Nothing to export.');
  const { target, project, garment } = request;
  if (!IMAGE_TARGETS.includes(target)) throw invalid('Choose what to export.');
  if (!project || typeof project !== 'object' || !project.regions) throw invalid('This design could not be read.');
  if (!garment || typeof garment !== 'object' || !garment.views) throw invalid('This garment is not available.');
  const rawScale = Number(request.scale ?? LIMITS.exportScale.default);
  if (!Number.isFinite(rawScale)) throw invalid('Choose an export size.');
  const scale = clamp(Math.round(rawScale), LIMITS.exportScale.min, LIMITS.exportScale.max);
  const base = { target, project, garment, scale, transparent: Boolean(request.transparent) };

  if (target === 'canvas' || target === 'garment') {
    return { ...base, viewIds: viewIdsOf(request.viewId ?? 'front', garment) };
  }
  if (target === 'pattern-tile') {
    const style = project.regions?.[request.regionId];
    const layerIndex = Number.isInteger(request.layerIndex) ? request.layerIndex : 0;
    const layer = style?.prints?.[layerIndex];
    if (!layer?.source) throw invalid('Select a region print to export as a tile.');
    const tilePixels = clamp(Math.round(Number(request.tilePixels) || LIMITS.tilePixels.default), LIMITS.tilePixels.min, LIMITS.tilePixels.max);
    return { ...base, regionId: request.regionId, layerIndex, layer, background: request.transparent ? null : style.color, tilePixels };
  }
  if (target === 'border') {
    const style = project.borders?.[request.slotId];
    if (!style) throw invalid('Select a border to export.');
    const borderLength = clamp(Math.round(Number(request.borderLength) || BORDER_LENGTH.default), BORDER_LENGTH.min, BORDER_LENGTH.max);
    return { ...base, slotId: request.slotId, style, borderLength };
  }
  // motif: a placed instance, or a library / upload source at a pixel size.
  if (request.instanceId) {
    const found = findInstance(project, viewIdsOf(request.viewId ?? 'both', garment), request.instanceId);
    if (!found) throw invalid('Select a motif to export.');
    return { ...base, instance: found.instance, source: found.instance.source, colors: found.instance.colors ?? {} };
  }
  if (!request.source || typeof request.source !== 'object') throw invalid('Select a motif to export.');
  const pixelSize = clamp(Math.round(Number(request.pixelSize) || MOTIF_PIXELS.default), MOTIF_PIXELS.min, MOTIF_PIXELS.max);
  return { ...base, instance: null, source: request.source, colors: request.colors ?? {}, pixelSize };
}

/**
 * Refuse outputs above CAPS.maxExportPixels.
 * @param {number} width  @param {number} height
 */
export function assertExportSize(width, height) {
  const w = Math.round(width);
  const h = Math.round(height);
  if (!(w > 0 && h > 0)) throw new AppError('export/invalid-request', 'This export has no size.');
  if (w * h > CAPS.maxExportPixels) {
    const megapixels = Math.round(CAPS.maxExportPixels / 1_000_000);
    throw new AppError(
      'export/too-large',
      `This export would be ${w.toLocaleString('en')} × ${h.toLocaleString('en')} px, over the ${megapixels}-megapixel limit. Choose a smaller size.`,
    );
  }
}

/** Output size of an artboard export before trimming (views side by side). */
export function artboardExportSize(viewCount, scale) {
  return { width: ARTBOARD.width * scale * viewCount, height: ARTBOARD.height * scale };
}
