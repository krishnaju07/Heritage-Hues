/*
 * engine/garment — the garment compositor (ARCHITECTURE §8.7): assets,
 * renderGarment, the live editor stack and hit tests. Pure canvas 2D.
 */
export { prepareGarmentAssets, collectImageRequests, getAssetImage, borderImageGetter } from './assets.js';
export { renderGarment, renderEditorLayers, compositeOverlays, createRenderFrame, MAX_RENDER_SCALE, MAX_CACHED_SCALE } from './render.js';
export { drawMotifInstances, drawMotifInstance, motifClipPath } from './motifs.js';
export { hitTestRegion, hitTestBorder, getSilhouetteBounds } from './hitTest.js';
export { LAYER_KEYS, OVERLAY_COMPOSITES, normalizeLayers } from './layers.js';
export { resolveStageColor } from './stage.js';
export { releaseScratch } from './scratch.js';
export { clearPieceCache } from './pieceCache.js';
