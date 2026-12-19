/*
 * Raster upload pipeline: header limits → decode → downscale → re-encode.
 * Re-encoding through a canvas drops EXIF, GPS and any trailing payload.
 * Decoder and encoder are injectable so tests run without a real canvas.
 */
import { CAPS } from '@/constants';
import { AppError, isSafeImageDataUrl } from '@/utils';
import { readRasterHeader } from './headers.js';

const WEBP_QUALITY = 0.92;

const tooBig = () =>
  new AppError(
    'upload/too-many-pixels',
    `This image is too large. Use one at most ${CAPS.uploadMaxSide} pixels on its longest side.`,
  );

/** Throw unless width × height are within the upload caps. */
export function assertRasterSize(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    throw new AppError('upload/corrupt', 'This image looks damaged and could not be read.');
  }
  if (
    width > CAPS.uploadMaxSide ||
    height > CAPS.uploadMaxSide ||
    width * height > CAPS.uploadPixels
  )
    throw tooBig();
}

/** Largest size within `maxSide` that keeps the aspect ratio (never upscales). */
export function fitWithin(width, height, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Default decoder: createImageBitmap honouring EXIF orientation.
 * @param {Blob} blob
 * @returns {Promise<ImageBitmap>}
 */
export async function decodeWithImageBitmap(blob) {
  if (typeof createImageBitmap !== 'function') {
    throw new AppError(
      'upload/unsupported-browser',
      'This browser cannot read images. Try a current version of Chrome, Safari, Firefox or Edge.',
    );
  }
  return createImageBitmap(blob, { imageOrientation: 'from-image' });
}

/**
 * Default encoder: draw onto a canvas at the target size and export a data URL.
 * @param {CanvasImageSource} image
 * @param {{ width: number, height: number }} size
 * @param {{ type: string, quality: number }} format
 * @returns {string} data URL
 */
export function encodeWithCanvas(image, { width, height }, { type, quality }) {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = canvas?.getContext('2d');
  if (!ctx) {
    throw new AppError(
      'upload/unsupported-browser',
      'This browser cannot prepare images. Try a current version of Chrome, Safari, Firefox or Edge.',
    );
  }
  canvas.width = width;
  canvas.height = height;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  const dataUrl = canvas.toDataURL(type, quality);
  canvas.width = 0;
  canvas.height = 0;
  return dataUrl;
}

/**
 * Validate, decode and re-encode a raster upload.
 * Images with alpha are stored as PNG, opaque ones as WebP.
 * @param {Uint8Array} bytes
 * @param {'image/png'|'image/jpeg'|'image/webp'} mime sniffed type
 * @param {{ decode?: (blob: Blob) => Promise<{ width: number, height: number, close?: () => void }>,
 *           encode?: (image: object, size: object, format: object) => string|Promise<string> }} [options]
 * @returns {Promise<{ dataUrl: string, width: number, height: number }>}
 */
export async function processRaster(
  bytes,
  mime,
  { decode = decodeWithImageBitmap, encode = encodeWithCanvas } = {},
) {
  const header = readRasterHeader(bytes, mime);
  assertRasterSize(header.width, header.height);
  let image;
  try {
    image = await decode(new Blob([bytes], { type: mime }));
  } catch (cause) {
    if (cause instanceof AppError) throw cause;
    throw new AppError(
      'upload/decode-failed',
      'This image could not be read. It may be damaged or in an unusual format.',
      { cause },
    );
  }
  try {
    assertRasterSize(image?.width, image?.height);
    const size = fitWithin(image.width, image.height, CAPS.storedRasterMaxSide);
    const type = header.hasAlpha ? 'image/png' : 'image/webp';
    const dataUrl = await encode(image, size, { type, quality: WEBP_QUALITY });
    if (!isSafeImageDataUrl(dataUrl)) {
      throw new AppError(
        'upload/encode-failed',
        'This image could not be prepared. Try saving it as a PNG.',
      );
    }
    return { dataUrl, ...size };
  } finally {
    image?.close?.();
  }
}
