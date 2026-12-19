import { getFabricTexture } from '@/engine/fabric';
import { renderBorderStrip } from '@/engine/border';
import { buildMotifSvg, loadSourceImage, sourceKey } from '@/engine/motif';
import { exportTile } from '@/engine/pattern';
import { isSafeImageDataUrl } from '@/utils';
import { colorsKey, svgToDataUrl } from './thumbCache.js';

/*
 * Thumbnail renderers for library tiles. Each returns a data URL (or null when
 * the source cannot be shown). Keys include every input that changes pixels.
 */

/**
 * Pixel size at which print and border tiles decode their motif artwork. One
 * size for every tile means one engine image per source and colours (the
 * engine's image cache holds 240, shared with the canvas), and a motif used by
 * both a print and a border preset is decoded once. 128 px covers a motif at
 * full band height on a border tile and a motif cell on a print swatch.
 */
export const TILE_SOURCE_PX = 128;

/** Square motif preview size in CSS px × 2 for crisp tiles on dense screens. */
export const MOTIF_THUMB_PX = 160;

/** Merge a recolour map over the motif's defaults (missing slots keep the default). */
export function motifColors(motif, colors) {
  return { ...(motif?.defaultColors ?? {}), ...(colors ?? {}) };
}

/** Cache key of a motif thumbnail. */
export function motifThumbKey(motif, colors, px = MOTIF_THUMB_PX) {
  return motif ? `motif:${motif.id}:${colorsKey(motifColors(motif, colors))}:${px}` : null;
}

/** Built-in motif → SVG data URL, fitted into a square box. */
export function renderMotifThumb(motif, colors, px = MOTIF_THUMB_PX) {
  if (!motif) return null;
  const [w, h] = motif.size ?? [100, 100];
  const fit = px / Math.max(w, h);
  return svgToDataUrl(
    buildMotifSvg(motif, motifColors(motif, colors), { width: w * fit, height: h * fit }),
  );
}

/**
 * Uploaded asset → displayable src. Raster data URLs pass the shared guard;
 * vector assets were sanitised on upload and are shown through <img>, where
 * scripts never run.
 * @param {object|null|undefined} asset
 */
export function assetThumbSrc(asset) {
  if (!asset) return null;
  if (asset.kind === 'raster') return isSafeImageDataUrl(asset.dataUrl) ? asset.dataUrl : null;
  if (asset.kind === 'vector' && typeof asset.svg === 'string' && /^\s*<svg[\s>]/.test(asset.svg)) {
    return svgToDataUrl(asset.svg);
  }
  return null;
}

/** Map a project palette onto the four motif slots ("preview in your palette"). */
export function paletteSlots(palette) {
  if (!Array.isArray(palette) || palette.length < 2) return null;
  const [primary, secondary, accent = secondary, ink = primary] = palette;
  return { primary, secondary, accent, ink };
}

export const TEXTURE_THUMB_PX = 160;

/**
 * Fabric swatch: the procedural texture (mid-grey, mean 128) laid over a base
 * colour with 'overlay', which keeps the colour and shows the weave.
 * @param {object} texture  §7.3 texture definition
 * @param {string} baseColor
 */
export function renderTextureThumb(texture, baseColor, px = TEXTURE_THUMB_PX) {
  if (!texture || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, px, px);
  const tile = getFabricTexture(texture.id, { width: px, height: px, scale: 1.6, seed: 11 });
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(tile, 0, 0, px, px);
  ctx.globalCompositeOperation = 'source-over';
  return canvas.toDataURL('image/png');
}

export const BORDER_THUMB_HEIGHT = 112;

/** Canvas (HTML or Offscreen) → PNG data URL. */
async function canvasToDataUrl(canvas) {
  if (typeof canvas.toDataURL === 'function') return canvas.toDataURL('image/png');
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * A border preset laid straight, as the engine paints it on the garment
 * (band ground, motif or strip layers, edge lines). Layer artwork is loaded
 * first so the synchronous strip renderer finds every image.
 * @param {object} style       BorderStyle (a preset's style)
 * @param {object} resolvers   engine resolvers (uploads)
 */
export async function renderBorderThumb(style, resolvers, heightPx = BORDER_THUMB_HEIGHT) {
  if (!style || !(style.width > 0)) return null;
  const scale = heightPx / style.width;
  const images = new Map();
  await Promise.all(
    (style.layers ?? [])
      .filter((layer) => layer.visible !== false)
      .map(async (layer) => {
        images.set(
          sourceKey(layer.source, layer.colors),
          await loadSourceImage(layer.source, layer.colors, TILE_SOURCE_PX, resolvers),
        );
      }),
  );
  const canvas = renderBorderStrip(style, {
    length: style.width * 3.6,
    scale,
    getImage: (layer) => images.get(sourceKey(layer.source, layer.colors)) ?? null,
  });
  return canvasToDataUrl(canvas);
}

export const PRINT_THUMB_PX = 200;

/**
 * A print preset as a seamless swatch: its first visible layer tiled by the
 * pattern engine over the preset's base colour.
 * @param {object} preset     §7.2 print preset
 * @param {object} resolvers  engine resolvers
 */
export async function renderPrintThumb(preset, resolvers, px = PRINT_THUMB_PX) {
  const layer = preset?.prints?.find((l) => l.visible !== false);
  if (!layer) return null;
  const image = await loadSourceImage(layer.source, layer.colors, TILE_SOURCE_PX, resolvers);
  return canvasToDataUrl(
    exportTile(layer, { pixelSize: px, image, background: preset.color ?? null }),
  );
}
