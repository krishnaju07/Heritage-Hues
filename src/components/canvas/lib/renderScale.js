/*
 * Render resolution for the live canvas (docs/ARCHITECTURE.md §3): device
 * pixels per garment unit, capped so the long side stays ≤ 2400 px while idle
 * and ≤ 1400 px while something is being dragged. Scales are bucketed so small
 * zoom changes do not trigger a re-render.
 */
import { ARTBOARD } from '@/constants';

export const PREVIEW_MAX_SIDE = 2400;
export const DRAFT_MAX_SIDE = 1400;
const LONG_SIDE = Math.max(ARTBOARD.width, ARTBOARD.height);

// Few, widely spaced steps: the first render at each new scale is the costly one.
const BUCKETS = Object.freeze([0.25, 0.4, 0.6, 0.9, 1.25, 1.6]);

/**
 * @param {{ zoom: number, dpr?: number, draft?: boolean }} input
 * @returns {number} scale (device px per garment unit)
 */
export function previewScale({ zoom, dpr = 1, draft = false }) {
  const max = (draft ? DRAFT_MAX_SIDE : PREVIEW_MAX_SIDE) / LONG_SIDE;
  const wanted = Math.max(0.05, (zoom || 0) * (dpr || 1) * (draft ? 0.6 : 1));
  const bucket = BUCKETS.find((b) => b >= wanted - 1e-6) ?? BUCKETS[BUCKETS.length - 1];
  return Math.min(bucket, max);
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

/** Scale for the detail loupe source: 2.5× the screen in 0.25 steps, capped for memory. */
export function loupeScale(zoom, dpr = 1) {
  const raw = (zoom || 0) * (dpr || 1) * 2.5;
  return Math.min(2.4, Math.max(0.5, Math.ceil(raw * 4) / 4));
}
