/*
 * getFabricTexture: tileable mid-grey weave tiles for soft-light compositing
 * (ARCHITECTURE §8.6), generated from the TextureParams of assets/textures.
 */
import { getTexture } from '@/assets/textures';
import { canvasFromPixels } from './canvasKit.js';
import { canvasCost, createLru } from './lru.js';
import { generateTexturePixels, normalizeTextureParams, planTextureTile } from './textureGen.js';

/** Used when a project names a texture id the library no longer has. */
export const FALLBACK_TEXTURE_PARAMS = Object.freeze({
  weave: 'plain',
  pitch: 3,
  slub: 0.1,
  noise: 0.3,
  contrast: 0.45,
  sheen: Object.freeze({ strength: 0, angle: 0, width: 0.5 }),
  sheer: false,
});

const tileCache = createLru({ max: 24, maxCost: 6_000_000, costOf: canvasCost });

/**
 * TextureParams for a texture id (falls back to a plain cotton-like weave).
 * @param {string} textureId
 */
export function resolveTextureParams(textureId) {
  const texture = typeof textureId === 'string' ? getTexture(textureId) : null;
  return normalizeTextureParams(texture?.params ?? FALLBACK_TEXTURE_PARAMS);
}

/**
 * Seamless fabric tile at a render scale (cached).
 * @param {string} textureId  §7.3 id ('silk', 'denim', …)
 * @param {{ width?: number, height?: number, scale?: number, seed?: number, params?: object }} [options]
 *        width/height = requested tile size in px (rounded to whole weave repeats; default ≈ 160 garment units);
 *        scale = px per garment unit (thread pitch is in garment units); params overrides the library params
 * @returns {HTMLCanvasElement|OffscreenCanvas} opaque grey tile, mean 128
 */
export function getFabricTexture(textureId, { width, height, scale = 1, seed = 1, params } = {}) {
  const resolved = params ? normalizeTextureParams(params) : resolveTextureParams(textureId);
  const plan = planTextureTile(resolved, { scale, width, height });
  const key = [
    textureId,
    JSON.stringify(resolved),
    plan.width,
    plan.height,
    plan.threadsX,
    plan.threadsY,
    plan.supersample,
    seed >>> 0,
  ].join('|');
  const cached = tileCache.get(key);
  if (cached) return cached;
  const pixels = generateTexturePixels(resolved, plan, seed);
  return tileCache.set(key, canvasFromPixels(pixels, plan.width, plan.height));
}
