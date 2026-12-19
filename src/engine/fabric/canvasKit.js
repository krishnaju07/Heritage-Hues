/*
 * Canvas helpers shared by the render engine (fabric, garment, export).
 * All canvases come from engine/canvas.js so tests can stub the factory.
 */
import { createCanvas } from '@/engine/canvas.js';

/** New canvas with integer, non-zero dimensions. */
export function newCanvas(width, height) {
  return createCanvas(Math.max(1, Math.ceil(width)), Math.max(1, Math.ceil(height)));
}

/**
 * 2D context. `readback` marks canvases whose pixels are read with getImageData
 * (CPU-backed in Chrome, far faster to read). Options apply on the first call only.
 */
export function context2d(canvas, { readback = false } = {}) {
  const ctx = canvas.getContext('2d', readback ? { willReadFrequently: true } : undefined);
  if (!ctx) throw new Error('2D canvas context unavailable');
  return ctx;
}

/**
 * Hand a canvas's pixel memory back now instead of at garbage collection (a 4× export canvas is
 * over 100 MB). Only for canvases nothing else holds: it is left as a 1 × 1 blank.
 */
export function releaseCanvas(canvas) {
  if (!canvas || typeof canvas !== 'object') return;
  try {
    canvas.width = 1;
    canvas.height = 1;
  } catch {
    // Transferred or detached canvases cannot be resized; the collector frees them.
  }
}

/** Fill a new canvas from RGBA bytes. */
export function canvasFromPixels(pixels, width, height) {
  const canvas = newCanvas(width, height);
  const ctx = context2d(canvas);
  const image = ctx.createImageData(width, height);
  image.data.set(pixels);
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Copy of a canvas (callers must never mutate cached canvases). */
export function cloneCanvas(source, { readback = false } = {}) {
  const canvas = newCanvas(source.width, source.height);
  context2d(canvas, { readback }).drawImage(source, 0, 0);
  return canvas;
}

/** Grey/tint field (0…1 alpha per cell) as a small canvas with one colour. */
export function alphaFieldCanvas(alpha, cols, rows, [r, g, b]) {
  const pixels = new Uint8ClampedArray(cols * rows * 4);
  for (let i = 0; i < alpha.length; i += 1) {
    const o = i * 4;
    pixels[o] = r;
    pixels[o + 1] = g;
    pixels[o + 2] = b;
    pixels[o + 3] = alpha[i] * 255;
  }
  return canvasFromPixels(pixels, cols, rows);
}

/**
 * Draw a grid-resolution field canvas stretched over the artboard so that cell
 * centres land on their garment positions.
 */
export function drawGridCanvas(ctx, canvas, { cell, scale, alpha = 1 }) {
  if (!canvas || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, canvas.width * cell * scale, canvas.height * cell * scale);
  ctx.restore();
}
