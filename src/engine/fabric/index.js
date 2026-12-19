/*
 * engine/fabric — fold fields, print displacement, procedural fabric textures,
 * sheen and ambient occlusion (ARCHITECTURE §8.6). Pure canvas 2D, no React.
 */
export { getFoldField, foldCellSize, foldPolylines, SHADE_TINT, LIGHT_TINT } from './foldField.js';
export { displaceCanvas, createScratch } from './displace.js';
export { getFabricTexture, resolveTextureParams, FALLBACK_TEXTURE_PARAMS } from './texture.js';
export { getAmbientOcclusion, paintCastShadow, paintInnerShadow } from './ambientOcclusion.js';
export { getSheenCanvas } from './sheen.js';
export { drawGridCanvas, newCanvas, context2d, cloneCanvas } from './canvasKit.js';
export { createLru, canvasCost } from './lru.js';
export {
  rasterizeFolds,
  computeDisplacement,
  computeFoldLighting,
  createGrid,
  foldKernel,
  foldTaper,
  sampleGrid,
  MAX_DISPLACEMENT,
  KEY_LIGHT,
} from './foldMath.js';
export { remapPixels } from './remap.js';
export {
  generateTexturePixels,
  planTextureTile,
  normalizeTextureParams,
  warpUp,
  WEAVES,
  WEAVE_REPEAT,
} from './textureGen.js';
export { computeSheen } from './sheenMath.js';
