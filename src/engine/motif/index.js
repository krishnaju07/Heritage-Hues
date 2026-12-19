/* Motif public API (docs/ARCHITECTURE.md §8.3). */
export { createResolvers, resolveSource, getSourceAspect, sourceKey } from './resolve.js';
export { buildMotifSvg, resolveMotifColors, escapeAttribute, isMotifDef } from './svg.js';
export { recolorSvg, extractSvgColors, vectorColorMap } from './recolor.js';
export {
  loadSourceImage,
  peekSourceImage,
  bucketPixelSize,
  clearSourceImageCache,
  getSourceImageCacheSize,
  IMAGE_BUCKETS,
  IMAGE_CACHE_LIMIT,
} from './imageCache.js';
export { sizeSvgMarkup } from './rasterize.js';
