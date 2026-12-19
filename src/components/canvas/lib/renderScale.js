/*
 * Render resolution for the live canvas (docs/ARCHITECTURE.md §3): device
 * pixels per garment unit, capped so the long side stays ≤ 2400 px while idle
 * and ≤ 1400 px while something is being dragged.
 *
 * Every canvas render (base layers, drafts, compare, loupe) uses one ladder of
 * scales, powers of 1.5. The engine caches fold fields, occlusion, overlays and
 * region pieces per scale, so a few shared rungs mean far fewer cold renders,
 * and the next rung up can be warmed ahead of a zoom (useRenderPrewarm).
 */
import { ARTBOARD } from '@/constants';

export const PREVIEW_MAX_SIDE = 2400;
export const DRAFT_MAX_SIDE = 1400;
/** Ratio between neighbouring render scales. */
export const SCALE_STEP = 1.5;

const LONG_SIDE = Math.max(ARTBOARD.width, ARTBOARD.height);
const IDLE_MAX = PREVIEW_MAX_SIDE / LONG_SIDE;
const DRAFT_MAX = DRAFT_MAX_SIDE / LONG_SIDE;
const LOUPE_MAX = 2.4;
const LOUPE_MIN = 0.5;
const MIN_SCALE = 0.05;
/** Rungs are rounded to 6 significant digits; this absorbs that rounding when reading a rung back. */
const RUNG_TOLERANCE = 1e-3;

const rungOf = (scale) => Math.log(scale) / Math.log(SCALE_STEP);
const scaleAt = (rung) => Number((SCALE_STEP ** rung).toPrecision(6));
const topRung = (max) => Math.floor(rungOf(max) + RUNG_TOLERANCE);

/**
 * The smallest ladder scale at or above `wanted`, never above the largest
 * ladder scale that fits under `max`.
 * @param {number} wanted
 * @param {number} max
 */
export function ladderScale(wanted, max) {
  const rung = Math.ceil(rungOf(Math.max(MIN_SCALE, Number(wanted) || 0)) - RUNG_TOLERANCE);
  return scaleAt(Math.min(rung, topRung(max)));
}

/**
 * @param {{ zoom: number, dpr?: number, draft?: boolean }} input
 * @returns {number} scale (device px per garment unit); drafts sit one rung below the idle scale
 */
export function previewScale({ zoom, dpr = 1, draft = false }) {
  const idle = ladderScale((zoom || 0) * (dpr || 1), IDLE_MAX);
  if (!draft) return idle;
  return Math.min(ladderScale(idle / SCALE_STEP, IDLE_MAX), scaleAt(topRung(DRAFT_MAX)));
}

/**
 * The idle render scale one rung above `scale`, or null when `scale` is already the sharpest.
 * @param {number} scale
 */
export function nextPreviewScale(scale) {
  if (!(scale > 0)) return null;
  const rung = Math.round(rungOf(scale)) + 1;
  return rung <= topRung(IDLE_MAX) ? scaleAt(rung) : null;
}

/**
 * On-screen pixel size for loading a motif image: its long side in device
 * pixels at a zoom rounded up to a power of two (so zooming does not reload
 * images every frame).
 * @param {{ width: number, height: number }} instance
 * @param {number} zoom
 * @param {number} [dpr]
 */
export function motifPixelSize(instance, zoom, dpr = 1) {
  const zoomBucket = 2 ** Math.ceil(Math.log2(Math.max(0.125, zoom || 0)));
  const long = Math.max(Math.abs(instance.width), Math.abs(instance.height));
  return Math.max(32, Math.min(4096, Math.ceil(long * zoomBucket * (dpr || 1))));
}

/** Scale for the detail loupe source: 2.5× the screen, on the same ladder, capped for memory. */
export function loupeScale(zoom, dpr = 1) {
  return ladderScale(Math.max(LOUPE_MIN, (zoom || 0) * (dpr || 1) * 2.5), LOUPE_MAX);
}
