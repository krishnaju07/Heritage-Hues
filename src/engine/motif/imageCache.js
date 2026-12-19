/*
 * Decoded source images, LRU-cached by source + colours + bucketed pixel size.
 * Buckets step by ~1.5× from 32 to 4096 px, so zooming re-uses images instead
 * of decoding a new one for every zoom level.
 */
import { AppError } from '@/utils';
import { createLruCache } from '../geometry/index.js';
import { rasterizeSource } from './rasterize.js';
import { resolveSource, sourceKey } from './resolve.js';

export const IMAGE_BUCKETS = Object.freeze([32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072, 4096]);
export const IMAGE_CACHE_LIMIT = 240;

/** @type {Map<string, Set<number>>} base key → buckets with a decoded image */
const ready = new Map();
const cache = createLruCache(IMAGE_CACHE_LIMIT, {
  onEvict: (_key, entry) => {
    const buckets = ready.get(entry.base);
    buckets?.delete(entry.bucket);
    if (buckets && buckets.size === 0) ready.delete(entry.base);
  },
});

/**
 * Smallest bucket ≥ the requested long-side pixel size (clamped to 32…4096).
 * @param {number} pixelSize
 */
export function bucketPixelSize(pixelSize) {
  const n = Number.isFinite(pixelSize) ? pixelSize : 256;
  return IMAGE_BUCKETS.find((b) => b >= n) ?? IMAGE_BUCKETS[IMAGE_BUCKETS.length - 1];
}

/**
 * Decode (or reuse) the image for a source at a pixel size. Concurrent callers share one decode.
 *
 * @param {object} source §4.1 Source
 * @param {Partial<Record<string, string>>} colors slot recolour
 * @param {number} pixelSize long side the caller will draw at, in device px
 * @param {import('./resolve.js').Resolvers} resolvers
 * @returns {Promise<CanvasImageSource>}
 */
export function loadSourceImage(source, colors, pixelSize, resolvers) {
  const base = sourceKey(source, colors);
  const bucket = bucketPixelSize(pixelSize);
  const key = `${base}@${bucket}`;
  const hit = cache.get(key);
  if (hit) return hit.promise;

  const resolved = resolveSource(source, resolvers);
  if (!resolved) {
    return Promise.reject(new AppError('engine/source-missing', 'This motif or upload is not available.'));
  }
  const entry = { base, bucket, image: null, promise: null };
  entry.promise = rasterizeSource(resolved, colors, bucket).then(
    (image) => {
      entry.image = image;
      if (cache.peek(key) === entry) {
        if (!ready.has(base)) ready.set(base, new Set());
        ready.get(base).add(bucket);
      }
      return image;
    },
    (error) => {
      if (cache.peek(key) === entry) cache.delete(key);
      if (error instanceof AppError) throw error;
      throw new AppError('engine/image-decode', 'This motif could not be drawn.', { cause: error });
    },
  );
  cache.set(key, entry);
  return entry.promise;
}

/**
 * Synchronous cache read for render loops. Returns the exact bucket when decoded, otherwise the
 * nearest decoded bucket of the same source and colours (larger preferred), otherwise null.
 *
 * @param {object} source
 * @param {Partial<Record<string, string>>} colors
 * @param {number} pixelSize
 * @returns {CanvasImageSource | null}
 */
export function peekSourceImage(source, colors, pixelSize) {
  const base = sourceKey(source, colors);
  const bucket = bucketPixelSize(pixelSize);
  const exact = cache.get(`${base}@${bucket}`);
  if (exact?.image) return exact.image;
  const buckets = ready.get(base);
  if (!buckets || buckets.size === 0) return null;
  const sorted = [...buckets].sort((a, b) => a - b);
  const fallback = sorted.find((b) => b > bucket) ?? sorted[sorted.length - 1];
  return cache.get(`${base}@${fallback}`)?.image ?? null;
}

/** Drop every cached image (tests, memory pressure). */
export function clearSourceImageCache() {
  cache.clear();
  ready.clear();
}

/** Number of cached entries (decoded or in flight). */
export function getSourceImageCacheSize() {
  return cache.size;
}
