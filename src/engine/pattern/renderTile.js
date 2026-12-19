/*
 * Seamless repeat tiles. The tile is an integer number of pixels and every motif
 * that crosses an edge is also drawn shifted by exactly one tile width/height,
 * so the copies' pixels line up across the wrap and no seam can appear.
 */
import { createCanvas } from '../canvas.js';
import { createLruCache } from '../geometry/index.js';
import { drawPlacements, placementRadius } from './draw.js';
import { imageAspect, isTilingRepeat, normalizePrintLayer } from './layer.js';
import { computeTile } from './tile.js';

/** Longest tile side in px; larger tiles are rendered smaller and scaled up by the pattern transform. */
export const MAX_TILE_PIXELS = 4096;

const tileCache = createLruCache(64);
const imageIds = new WeakMap();
let nextImageId = 1;

/** Stable small id per image object (cache keys). */
export function imageId(image) {
  if (!imageIds.has(image)) {
    imageIds.set(image, nextImageId);
    nextImageId += 1;
  }
  return imageIds.get(image);
}

/**
 * Tile pixel size for a tile at a pixel scale (capped at MAX_TILE_PIXELS on the long side).
 * @returns {{ width: number, height: number }}
 */
export function tilePixelSize(tileWidth, tileHeight, pixelScale) {
  const ps = Math.min(pixelScale, MAX_TILE_PIXELS / Math.max(tileWidth, tileHeight));
  return { width: Math.max(1, Math.round(tileWidth * ps)), height: Math.max(1, Math.round(tileHeight * ps)) };
}

/**
 * Draw a tile's placements, plus wrapped copies of motifs that cross its edges, into ctx whose
 * transform maps tile units to pixels.
 */
export function drawTileContents(ctx, image, tile) {
  const { width: W, height: H, placements, motifWidth, motifHeight } = tile;
  const radius = placementRadius(motifWidth, motifHeight);
  // A rotated motif can reach further than one tile when the tile is thinner than the motif.
  const reachX = Math.ceil(radius / W);
  const reachY = Math.ceil(radius / H);
  for (let ky = -reachY; ky <= reachY; ky += 1) {
    for (let kx = -reachX; kx <= reachX; kx += 1) {
      const ox = kx * W;
      const oy = ky * H;
      const visible = placements.filter(
        (p) => p.x + ox + radius > 0 && p.x + ox - radius < W && p.y + oy + radius > 0 && p.y + oy - radius < H,
      );
      if (visible.length) drawPlacements(ctx, image, visible, motifWidth, motifHeight, { dx: ox, dy: oy });
    }
  }
}

/**
 * Render one seamless repeat tile of a tiling print layer.
 * Cached per image + geometry + pixel size; do not draw into the returned canvas.
 *
 * @param {object} layer PrintLayer with a tiling repeat
 * @param {CanvasImageSource} image the motif image (from loadSourceImage / peekSourceImage)
 * @param {number} pixelScale device px per garment unit
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function renderTile(layer, image, pixelScale) {
  const l = normalizePrintLayer(layer);
  if (!isTilingRepeat(l.repeat)) throw new RangeError(`renderTile: "${l.repeat}" is not a tiling repeat`);
  if (!image) throw new TypeError('renderTile needs an image');
  const ps = Number.isFinite(pixelScale) && pixelScale > 0 ? pixelScale : 1;
  const tile = computeTile(l, { aspect: imageAspect(image) });
  const px = tilePixelSize(tile.width, tile.height, ps);
  const key = [imageId(image), l.repeat, l.size, l.spacingX, l.spacingY, l.rotation, px.width, px.height].join('|');
  const hit = tileCache.get(key);
  if (hit) return hit;

  const canvas = createCanvas(px.width, px.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context is not available');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(px.width / tile.width, 0, 0, px.height / tile.height, 0, 0);
  drawTileContents(ctx, image, tile);
  tileCache.set(key, canvas);
  return canvas;
}

/** Drop cached tiles (tests, memory pressure). */
export function clearTileCache() {
  tileCache.clear();
}
