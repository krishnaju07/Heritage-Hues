/*
 * Decode a resolved source into a canvas of a given pixel size. SVG markup is
 * decoded through a Blob URL (data URL fallback) and drawn once, so render loops
 * draw cheap bitmaps instead of re-rasterising vectors on every frame.
 */
import { AppError, isSafeImageDataUrl } from '@/utils';
import { createCanvas } from '../canvas.js';
import { toHex } from '../color/index.js';
import { buildMotifSvg } from './svg.js';
import { recolorSvg, vectorColorMap } from './recolor.js';
import { aspectOfResolved } from './resolve.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Pixel box for an aspect ratio whose long side is `longSide`. */
export function fitBox(aspect, longSide) {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const side = Math.max(1, Math.round(longSide));
  return a >= 1 ? [side, Math.max(1, Math.round(side / a))] : [Math.max(1, Math.round(side * a)), side];
}

/** Absolute length in user units ("120", "120px"); percentages and other units are ignored. */
function readLength(value) {
  const match = /^\s*(\d+\.?\d*|\.\d+)(px)?\s*$/i.exec(String(value ?? ''));
  const n = match ? Number(match[1]) : Number.NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Give the root <svg> an explicit pixel size so the browser rasterises it crisply at that size.
 * Adds a viewBox from the original width/height when the markup has none, and the SVG namespace
 * when it is missing (required for SVG-as-image).
 * @param {string} svg
 * @param {number} width
 * @param {number} height
 */
export function sizeSvgMarkup(svg, width, height) {
  return svg.replace(/<svg\b[^>]*>/i, (tag) => {
    const attr = (name) => new RegExp(`\\s${name}\\s*=\\s*(["'])(.*?)\\1`, 'i').exec(tag)?.[2];
    let open = tag.replace(/\s(width|height)\s*=\s*(["']).*?\2/gi, '');
    if (!attr('viewBox')) {
      const w = readLength(attr('width'));
      const h = readLength(attr('height'));
      if (w && h) open = open.replace(/^<svg/i, `<svg viewBox="0 0 ${w} ${h}"`);
    }
    if (!/\sxmlns\s*=/.test(open)) open = open.replace(/^<svg/i, `<svg xmlns="${SVG_NS}"`);
    return open.replace(/^<svg/i, `<svg width="${width}" height="${height}"`);
  });
}

async function decodeImage(src) {
  if (typeof Image === 'undefined') throw new Error('Image decoding is not available in this environment');
  const image = new Image();
  image.decoding = 'async';
  if (typeof image.decode === 'function') {
    image.src = src;
    await image.decode();
    return image;
  }
  return new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The image could not be decoded'));
    image.src = src;
  });
}

function drawToCanvas(image, width, height) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context is not available');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Decode SVG markup and draw it into a canvas of exactly width × height px. */
export async function rasterizeSvg(svg, width, height) {
  const canUseBlob = typeof Blob !== 'undefined' && typeof URL?.createObjectURL === 'function';
  const url = canUseBlob
    ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  try {
    const image = await decodeImage(url);
    return drawToCanvas(image, width, height);
  } finally {
    if (canUseBlob) URL.revokeObjectURL(url);
  }
}

/** Halve repeatedly so large downscales stay smooth (bilinear alone aliases past 2×). */
function downscale(image, width, height) {
  let current = image;
  let cw = image.naturalWidth || image.width;
  let ch = image.naturalHeight || image.height;
  while (cw / 2 >= width * 1.05 && ch / 2 >= height * 1.05) {
    cw = Math.max(width, Math.round(cw / 2));
    ch = Math.max(height, Math.round(ch / 2));
    current = drawToCanvas(current, cw, ch);
  }
  return drawToCanvas(current, width, height);
}

async function rasterizeRaster(asset, colors, bucket) {
  if (!isSafeImageDataUrl(asset.dataUrl)) throw new AppError('engine/unsafe-image', 'This image could not be used.');
  const image = await decodeImage(asset.dataUrl);
  const natural = Math.max(image.naturalWidth || 0, image.naturalHeight || 0) || bucket;
  const [w, h] = fitBox((image.naturalWidth || 1) / (image.naturalHeight || 1), Math.min(bucket, natural));
  const canvas = downscale(image, w, h);
  const tint = toHex(colors?.primary);
  if (tint) {
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }
  return canvas;
}

/**
 * Rasterise a resolved source at a bucketed long-side pixel size.
 * @param {import('./resolve.js').ResolvedSource} resolved
 * @param {Partial<Record<string, string>>} [colors]
 * @param {number} bucket long side in px
 * @returns {Promise<HTMLCanvasElement | OffscreenCanvas>}
 */
export async function rasterizeSource(resolved, colors, bucket) {
  if (resolved.kind === 'raster') return rasterizeRaster(resolved.asset, colors, bucket);
  const [w, h] = fitBox(aspectOfResolved(resolved), bucket);
  const svg =
    resolved.kind === 'motif'
      ? buildMotifSvg(resolved.motif, colors, { width: w, height: h })
      : sizeSvgMarkup(recolorSvg(resolved.asset.svg, vectorColorMap(resolved.asset, colors)), w, h);
  return rasterizeSvg(svg, w, h);
}
