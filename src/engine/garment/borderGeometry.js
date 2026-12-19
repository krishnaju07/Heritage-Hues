/*
 * Exact border band geometry for one project border slot on a garment view,
 * in garment units: what the canvas needs to outline or highlight a border
 * exactly where the compositor paints it (band ∩ its visible clip regions).
 */
import { getPathBounds, pointsToPathData } from '@/engine/geometry';
import { bandBounds, viewBorderGeometry } from './borderWarp.js';
import { borderStyleOf, regionStyleOf } from './projectView.js';

/**
 * @typedef {object} BorderGeometry
 * @property {string} slotId
 * @property {'front'|'back'} viewId
 * @property {number} width          band width used (garment units)
 * @property {boolean} visible       the slot style is visible with a width > 0 and some clip region shows
 * @property {string} bandPath       closed path data of the whole band (every segment), nonzero fill
 * @property {Array<{ bandPath: string, closed: boolean, length: number, centerline: Array<[number, number]>,
 *   outerEdge: Array<[number, number]>, innerEdge: Array<[number, number]> }>} segments
 *   one per subpath of the slot (a pair of cuffs → 2); a closed segment's bandPath is a ring (nonzero)
 * @property {{ x: number, y: number, width: number, height: number }} bounds  of the band
 * @property {string[]} clipRegionIds  visible regions the band is cut to (the compositor's clip)
 * @property {string[]} clipPaths      their path data, in the same order
 * @property {{ x: number, y: number, width: number, height: number } | null} clipBounds
 */

/** Closed outline of one band segment, built like engine/border's own band path. */
function segmentBandPath(segment) {
  const inner = [...segment.innerEdge].reverse();
  if (segment.closed) return `${pointsToPathData(segment.outerEdge, true)}${pointsToPathData(inner, true)}`;
  return pointsToPathData([...segment.outerEdge, ...inner], true);
}

const segmentOf = (segment) => ({
  bandPath: segmentBandPath(segment),
  closed: Boolean(segment.closed),
  length: segment.length,
  centerline: segment.centerline,
  outerEdge: segment.outerEdge,
  innerEdge: segment.innerEdge,
});

/**
 * Band geometry of a border slot on a view, resolved against the project (style width, visible clip
 * regions). Draw `bandPath` clipped to the union of `clipPaths` to match the render exactly.
 * @param {object} garment GarmentDef
 * @param {'front'|'back'} viewId
 * @param {object} project
 * @param {string} slotId
 * @param {{ width?: number }} [options]  width: override the style width (e.g. while a slider drags)
 * @returns {BorderGeometry | null} null when the slot is not on this view or has no width
 */
export function getBorderGeometry(garment, viewId, project, slotId, { width } = {}) {
  const view = garment?.views?.[viewId];
  if (!view || !Array.isArray(view.regions) || typeof slotId !== 'string') return null;
  const entries = (view.borders ?? []).filter((entry) => entry?.id === slotId && typeof entry.path === 'string');
  if (entries.length === 0) return null;
  const style = borderStyleOf(project, slotId);
  const bandWidth = Number.isFinite(width) && width > 0 ? width : (style?.width ?? 0);
  if (!(bandWidth > 0)) return null;

  const segments = [];
  const bandPaths = [];
  const clipRegionIds = [];
  for (const entry of entries) {
    const geometry = viewBorderGeometry(entry, bandWidth);
    if (geometry.bandPath) bandPaths.push(geometry.bandPath);
    for (const part of geometry.segments ?? []) if (part?.outerEdge?.length > 1) segments.push(segmentOf(part));
    for (const regionId of entry.clip ?? []) {
      const region = view.regions.find((r) => r.id === regionId);
      if (region && regionStyleOf(project, regionId).visible && !clipRegionIds.includes(regionId)) clipRegionIds.push(regionId);
    }
  }
  if (segments.length === 0) return null;
  const bounds = bandBounds({ segments });
  const clipPaths = clipRegionIds.map((id) => view.regions.find((r) => r.id === id).path);
  const clipBounds = clipPaths.length
    ? clipPaths.map((d) => getPathBounds(d)).reduce((a, b) => {
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
      })
    : null;
  return {
    slotId,
    viewId,
    width: bandWidth,
    visible: Boolean(style?.visible) && clipRegionIds.length > 0,
    // The very path hit testing uses (engine/border's band outline of every subpath).
    bandPath: bandPaths.join(''),
    segments,
    bounds,
    clipRegionIds,
    clipPaths,
    clipBounds,
  };
}
