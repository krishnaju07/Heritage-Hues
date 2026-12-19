/*
 * Hit testing in garment units (ARCHITECTURE §8.7, §14): which region or
 * border band is under a point, topmost first (reverse draw order).
 */
import { getPathBounds, isPointInPath } from '@/engine/geometry';
import { viewBorderGeometry } from './borderWarp.js';
import { borderStyleOf, regionStyleOf } from './projectView.js';

const silhouetteCache = new WeakMap();

const viewOf = (garment, viewId) => {
  const view = garment?.views?.[viewId];
  return view && Array.isArray(view.regions) ? view : null;
};

/**
 * Topmost region under (x, y).
 * @param {object} garment
 * @param {'front'|'back'} viewId
 * @param {number} x  garment units
 * @param {number} y
 * @param {{ project?: object }} [options]  with a project, hidden regions are skipped
 * @returns {string|null} region id
 */
export function hitTestRegion(garment, viewId, x, y, { project } = {}) {
  const view = viewOf(garment, viewId);
  if (!view || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  for (let i = view.regions.length - 1; i >= 0; i -= 1) {
    const region = view.regions[i];
    if (project && !regionStyleOf(project, region.id).visible) continue;
    if (isPointInPath(region.path, x, y)) return region.id;
  }
  return null;
}

/**
 * Topmost visible border band under (x, y): inside the band and inside one of its visible clip regions.
 * @param {object} garment
 * @param {'front'|'back'} viewId
 * @param {object} project
 * @param {number} x  garment units
 * @param {number} y
 * @returns {string|null} border slot id
 */
export function hitTestBorder(garment, viewId, project, x, y) {
  const view = viewOf(garment, viewId);
  if (!view || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const borders = view.borders ?? [];
  for (let i = borders.length - 1; i >= 0; i -= 1) {
    const entry = borders[i];
    const style = borderStyleOf(project, entry.id);
    if (!style?.visible || style.width <= 0) continue;
    const { bandPath } = viewBorderGeometry(entry, style.width);
    if (!bandPath || !isPointInPath(bandPath, x, y)) continue;
    const inClip = (entry.clip ?? []).some((regionId) => {
      const region = view.regions.find((r) => r.id === regionId);
      return region && regionStyleOf(project, regionId).visible && isPointInPath(region.path, x, y);
    });
    if (inClip) return entry.id;
  }
  return null;
}

/**
 * Bounds of a view's silhouette in garment units (cached).
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function getSilhouetteBounds(garment, viewId) {
  const view = viewOf(garment, viewId);
  if (!view) return { x: 0, y: 0, width: 0, height: 0 };
  let bounds = silhouetteCache.get(view);
  if (!bounds) {
    bounds = getPathBounds(view.silhouette);
    silhouetteCache.set(view, bounds);
  }
  return bounds;
}
