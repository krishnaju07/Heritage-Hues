/*
 * engine/garment — the garment compositor (ARCHITECTURE §8.7): assets,
 * renderGarment, the live editor stack and hit tests. Pure canvas 2D.
 */
export {
  prepareGarmentAssets,
  collectImageRequests,
  getAssetImage,
  borderImageGetter,
  isMissingSource,
  loadSourceImageOrNull,
} from './assets.js';
export {
  renderGarment,
  renderGarmentAsync,
  renderEditorLayers,
  renderEditorLayersAsync,
  countRenderSteps,
  compositeOverlays,
  createRenderFrame,
  RENDER_UNITS,
  MAX_RENDER_SCALE,
  MAX_CACHED_SCALE,
} from './render.js';
export { prewarm, prewarm as prewarmGarment, PREWARM_BUDGET_MS } from './prewarm.js';
export { getBorderGeometry } from './borderGeometry.js';
export { buildBorderGeometry } from '@/engine/border';
export { drawMotifInstances, drawMotifInstance, motifClipPath } from './motifs.js';
export { hitTestRegion, hitTestBorder, getSilhouetteBounds } from './hitTest.js';
export { LAYER_KEYS, OVERLAY_COMPOSITES, normalizeLayers } from './layers.js';
export { resolveStageColor } from './stage.js';
export { releaseScratch } from './scratch.js';
export { clearPieceCache } from './pieceCache.js';
export { clearWarmth } from './warmth.js';
