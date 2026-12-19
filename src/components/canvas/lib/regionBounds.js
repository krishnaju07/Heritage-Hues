/*
 * Bounds of a garment view's regions (snap targets for alignment guides),
 * measured once per view with Konva's path parser and cached.
 */
import Konva from 'konva';

const cache = new WeakMap();

/**
 * @param {{ regions: Array<{ id: string, path: string }> } | null | undefined} garmentView
 * @returns {Array<{ id: string, x: number, y: number, width: number, height: number }>}
 */
export function getRegionBounds(garmentView) {
  if (!garmentView?.regions) return [];
  let list = cache.get(garmentView);
  if (!list) {
    list = garmentView.regions.map((region) => {
      const rect = new Konva.Path({ data: region.path }).getSelfRect();
      return { id: region.id, x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    });
    cache.set(garmentView, list);
  }
  return list;
}
