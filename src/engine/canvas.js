/*
 * The engine's only canvas factory. Everything that needs a scratch or output
 * canvas calls createCanvas, so tests can swap in a stub with setCanvasFactory.
 */

/** Largest side the engine will allocate (Chrome/Safari limits sit at 16 384 / 32 767). */
export const MAX_CANVAS_SIDE = 16384;

/** @type {((width: number, height: number) => HTMLCanvasElement | OffscreenCanvas) | null} */
let factory = null;

function toSide(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new RangeError(`Canvas size must be a finite number, got ${value}`);
  return Math.min(MAX_CANVAS_SIDE, Math.max(1, Math.ceil(n)));
}

/**
 * Create a canvas of at least 1 × 1 px (sizes are rounded up and capped at MAX_CANVAS_SIDE).
 * Browser: an HTMLCanvasElement (drawable by Konva and the DOM); workers: an OffscreenCanvas.
 *
 * @param {number} width
 * @param {number} height
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function createCanvas(width, height) {
  const w = toSide(width);
  const h = toSide(height);
  if (factory) return factory(w, h);
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('No canvas implementation is available in this environment');
}

/**
 * Replace the canvas factory (tests, workers). Pass null to restore the default.
 * @param {((width: number, height: number) => any) | null} next
 */
export function setCanvasFactory(next) {
  if (next !== null && typeof next !== 'function') throw new TypeError('Canvas factory must be a function or null');
  factory = next;
}
