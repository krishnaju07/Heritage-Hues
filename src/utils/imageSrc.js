/*
 * The one image-source guard. Raster images that come from people (uploads,
 * stored assets) must be base64 PNG, JPEG or WebP data URLs, nothing else:
 * no remote URLs, no paths, no SVG data URLs (SVG travels as sanitised markup).
 */
const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** @param {unknown} src */
export function isSafeImageDataUrl(src) {
  return typeof src === 'string' && src.length < 40_000_000 && SAFE_IMAGE_DATA_URL.test(src);
}
