/*
 * Reusable scratch canvases for synchronous multi-pass drawing (warps). Each
 * named slot keeps one canvas; it is resized (and so cleared) on every use.
 * Never hand a scratch canvas to a caller: it is overwritten by the next call.
 */
import { createCanvas } from '../canvas.js';

/** @type {Map<string, { canvas: any, ctx: CanvasRenderingContext2D }>} */
const slots = new Map();

/**
 * @param {string} name slot name; slots that read pixels back must use a name of their own
 * @param {number} width
 * @param {number} height
 * @param {{ willReadFrequently?: boolean }} [options]
 * @returns {{ canvas: HTMLCanvasElement | OffscreenCanvas, ctx: CanvasRenderingContext2D }}
 */
export function getScratch(name, width, height, { willReadFrequently = false } = {}) {
  let slot = slots.get(name);
  if (!slot) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d', { willReadFrequently });
    if (!ctx) throw new Error('2D canvas context is not available');
    slot = { canvas, ctx };
    slots.set(name, slot);
  }
  const w = Math.max(1, Math.ceil(width));
  const h = Math.max(1, Math.ceil(height));
  if (slot.canvas.width !== w || slot.canvas.height !== h) {
    slot.canvas.width = w;
    slot.canvas.height = h;
  } else {
    slot.ctx.setTransform(1, 0, 0, 1, 0, 0);
    slot.ctx.clearRect(0, 0, w, h);
  }
  slot.ctx.setTransform(1, 0, 0, 1, 0, 0);
  slot.ctx.globalAlpha = 1;
  slot.ctx.globalCompositeOperation = 'source-over';
  slot.ctx.imageSmoothingEnabled = true;
  slot.ctx.imageSmoothingQuality = 'high';
  return slot;
}

/** Release every scratch canvas (tests, memory pressure). */
export function releaseScratch() {
  for (const { canvas } of slots.values()) {
    canvas.width = 1;
    canvas.height = 1;
  }
  slots.clear();
}
