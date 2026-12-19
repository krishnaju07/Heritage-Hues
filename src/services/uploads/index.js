/* Uploads (ARCHITECTURE §10.2): the only way user files enter the app. */
export { processUpload, declaredType, displayNameFor } from './processUpload.js';
export { sanitizeSvg, isUnsafeCss, hasExternalUrl, FORBIDDEN_ELEMENTS } from './svgSanitizer.js';
export { sniffImageType, readPngHeader, readJpegHeader, readWebpHeader, readRasterHeader } from './headers.js';
export { processRaster, assertRasterSize, fitWithin, decodeWithImageBitmap, encodeWithCanvas } from './raster.js';
export { canonicalColor } from './svgColors.js';
export { isSafeImageDataUrl } from '@/utils';
