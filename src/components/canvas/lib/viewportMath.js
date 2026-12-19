/*
 * Viewport maths for the design canvas. A viewport is { zoom, pan }: `zoom` is
 * CSS pixels per garment unit (1 = 100 %) and `pan` is the on-screen position
 * of the artboard origin inside the canvas container, in CSS pixels. So
 * screen = garment × zoom + pan. Everything here is pure and unit tested.
 */
import { ARTBOARD } from '@/constants';
import { clamp } from '@/utils';

/**
 * Zoom bounds (25 – 800 %), the same as the editor store's ZOOM_LIMITS (a test
 * keeps them equal). Fit may go below the minimum on very small screens.
 */
export const ZOOM_LIMITS = Object.freeze({ min: 0.25, max: 8 });

/** Steps used by zoom in / zoom out buttons and shortcuts. */
export const ZOOM_STEPS = Object.freeze([0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8]);

/** Fixed zoom levels offered by the toolbar's zoom menu (besides "Fit"). */
export const ZOOM_PRESETS = Object.freeze([0.5, 1, 2, 4]);

/** The full artboard in garment units. */
export const ARTBOARD_BOUNDS = Object.freeze({ x: 0, y: 0, width: ARTBOARD.width, height: ARTBOARD.height });

/**
 * Clamp a zoom to the allowed range. The lower bound relaxes to `fitZoom` so
 * "fit to screen" always works, even in a tiny container.
 * @param {number} zoom
 * @param {number} [fitZoom]
 */
export function clampZoom(zoom, fitZoom) {
  const min = Number.isFinite(fitZoom) && fitZoom > 0 ? Math.min(ZOOM_LIMITS.min, fitZoom) : ZOOM_LIMITS.min;
  if (!Number.isFinite(zoom)) return min;
  return clamp(zoom, min, ZOOM_LIMITS.max);
}

/** @param {{x:number,y:number}} point screen point @param {{zoom:number,pan:{x:number,y:number}}} view */
export function screenToGarment(point, view) {
  return { x: (point.x - view.pan.x) / view.zoom, y: (point.y - view.pan.y) / view.zoom };
}

/** @param {{x:number,y:number}} point garment point @param {{zoom:number,pan:{x:number,y:number}}} view */
export function garmentToScreen(point, view) {
  return { x: point.x * view.zoom + view.pan.x, y: point.y * view.zoom + view.pan.y };
}

/**
 * Zoom to `nextZoom` keeping the garment point under `anchor` (screen px) fixed.
 * @returns {{ zoom: number, pan: { x: number, y: number } }}
 */
export function zoomAroundPoint(view, nextZoom, anchor) {
  const g = screenToGarment(anchor, view);
  return { zoom: nextZoom, pan: { x: anchor.x - g.x * nextZoom, y: anchor.y - g.y * nextZoom } };
}

/**
 * Breathing room around the artboard when fitting. The bottom inset keeps the
 * garment clear of the floating toolbar.
 * @param {{ width: number, height: number }} size container size
 */
export function defaultFitInsets(size) {
  const pad = clamp(Math.round(Math.min(size.width, size.height) * 0.05), 16, 48);
  return { top: pad, right: pad, bottom: pad + 64, left: pad };
}

/**
 * Viewport that shows `bounds` (garment units) as large as possible inside the
 * container minus `insets`, centred.
 * @param {{ width: number, height: number }} size
 * @param {{ x: number, y: number, width: number, height: number }} [bounds]
 * @param {{ top: number, right: number, bottom: number, left: number }} [insets]
 * @param {{ maxZoom?: number }} [options]
 */
export function fitViewport(size, bounds = ARTBOARD_BOUNDS, insets = defaultFitInsets(size), options = {}) {
  const availW = Math.max(1, size.width - insets.left - insets.right);
  const availH = Math.max(1, size.height - insets.top - insets.bottom);
  const raw = Math.min(availW / Math.max(1, bounds.width), availH / Math.max(1, bounds.height));
  const zoom = Math.max(0.02, Math.min(raw, options.maxZoom ?? ZOOM_LIMITS.max));
  const centerX = insets.left + availW / 2;
  const centerY = insets.top + availH / 2;
  return {
    zoom,
    pan: {
      x: centerX - (bounds.x + bounds.width / 2) * zoom,
      y: centerY - (bounds.y + bounds.height / 2) * zoom,
    },
  };
}

/**
 * The next zoom step above (direction 1) or below (direction -1) the current zoom.
 * @param {number} zoom
 * @param {1|-1} direction
 */
export function stepZoom(zoom, direction) {
  const epsilon = 0.001;
  if (direction > 0) return ZOOM_STEPS.find((step) => step > zoom + epsilon) ?? ZOOM_LIMITS.max;
  for (let i = ZOOM_STEPS.length - 1; i >= 0; i -= 1) if (ZOOM_STEPS[i] < zoom - epsilon) return ZOOM_STEPS[i];
  return ZOOM_LIMITS.min;
}

/**
 * Multiplicative zoom factor for one wheel event. Mouse wheels send ±100 px
 * notches; trackpad pinches send small ctrl+wheel deltas, so both feel right.
 * @param {number} deltaY
 * @param {number} [deltaMode] 0 = pixels, 1 = lines, 2 = pages
 */
export function wheelZoomFactor(deltaY, deltaMode = 0) {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
  return Math.exp(-clamp(pixels, -120, 120) * 0.0045);
}

/**
 * Pan (in screen px) for one plain wheel event: two-finger scroll on a
 * trackpad, or a mouse wheel (shift turns vertical wheel motion horizontal).
 */
export function wheelPanDelta({ deltaX, deltaY, deltaMode = 0, shiftKey = false }) {
  const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1;
  const dx = deltaX * unit;
  const dy = deltaY * unit;
  return shiftKey && Math.abs(dx) < 1 ? { x: -dy, y: 0 } : { x: -dx, y: -dy };
}

/**
 * Two-pointer pinch: zoom by the change in finger distance around the moving
 * midpoint, which also pans.
 * @param {{zoom:number,pan:{x:number,y:number}}} start viewport when the pinch began
 * @param {[{x:number,y:number},{x:number,y:number}]} startPoints
 * @param {[{x:number,y:number},{x:number,y:number}]} points
 * @param {number} [fitZoom]
 */
export function pinchViewport(start, startPoints, points, fitZoom) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) || 1;
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const startMid = mid(...startPoints);
  const nowMid = mid(...points);
  const zoom = clampZoom(start.zoom * (dist(...points) / dist(...startPoints)), fitZoom);
  const g = screenToGarment(startMid, start);
  return { zoom, pan: { x: nowMid.x - g.x * zoom, y: nowMid.y - g.y * zoom } };
}

/** True when two viewports are visually identical. */
export function sameViewport(a, b) {
  return (
    !!a &&
    !!b &&
    Math.abs(a.zoom - b.zoom) < 1e-4 &&
    Math.abs(a.pan.x - b.pan.x) < 0.25 &&
    Math.abs(a.pan.y - b.pan.y) < 0.25
  );
}

/** Zoom as a whole percentage for labels: 0.5 → 50. */
export function zoomPercent(zoom) {
  return Math.round((zoom || 0) * 100);
}
