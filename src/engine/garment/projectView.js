/*
 * Reading a project against a garment view. The compositor trusts validated
 * projects, but still tolerates partial styles (garment defaults, fixtures)
 * so a missing field never crashes a render.
 */
import { REALISM_DEFAULT, FABRIC_DEFAULT } from '@/constants';
import { AppError } from '@/utils/errors.js';
import { clamp } from '@/utils/math.js';

export const FALLBACK_REGION_COLOR = '#e9e2d6';
/** Sheer fabrics let this much of the stage through. */
export const SHEER_OPACITY = 0.86;

/**
 * The view geometry, or an AppError when the garment has no such view.
 * @param {object} garment GarmentDef
 * @param {string} viewId
 */
export function getView(garment, viewId) {
  const view = garment?.views?.[viewId];
  if (!view || !Array.isArray(view.regions)) {
    throw new AppError('render/unknown-view', 'This garment view is not available.');
  }
  return view;
}

/** Complete RegionStyle for a region id (defaults for missing fields). */
export function regionStyleOf(project, regionId) {
  const style = project?.regions?.[regionId] ?? {};
  return {
    visible: style.visible !== false,
    color: typeof style.color === 'string' ? style.color : FALLBACK_REGION_COLOR,
    opacity: clamp(Number.isFinite(style.opacity) ? style.opacity : 1, 0, 1),
    prints: Array.isArray(style.prints) ? style.prints : [],
  };
}

/** BorderStyle for a slot, or null when the slot is unset. */
export function borderStyleOf(project, slotId) {
  const style = project?.borders?.[slotId];
  if (!style || typeof style !== 'object') return null;
  return {
    ...style,
    visible: style.visible !== false,
    width: clamp(Number(style.width) || 0, 0, 600),
    opacity: clamp(Number.isFinite(style.opacity) ? style.opacity : 1, 0, 1),
    layers: Array.isArray(style.layers) ? style.layers : [],
  };
}

/** Visible regions of a view in draw order, with their styles. */
export function visibleRegions(project, view) {
  const out = [];
  for (const region of view.regions) {
    const style = regionStyleOf(project, region.id);
    if (style.visible && style.opacity > 0) out.push({ region, style });
  }
  return out;
}

/** Region ids of the view that are hidden in the project (sorted, for cache keys). */
export function hiddenRegionIds(project, view) {
  return view.regions
    .filter((region) => {
      const style = regionStyleOf(project, region.id);
      return !style.visible || style.opacity <= 0;
    })
    .map((region) => region.id)
    .sort();
}

/** Visible print layers of a region style. */
export function visiblePrints(style) {
  return style.prints.filter((layer) => layer && layer.visible !== false && layer.source && (layer.opacity ?? 1) > 0);
}

/** Realism sliders with defaults, each clamped to 0…1. */
export function realismOf(project) {
  const r = project?.realism ?? {};
  const pick = (key) => clamp(Number.isFinite(r[key]) ? r[key] : REALISM_DEFAULT[key], 0, 1);
  return { folds: pick('folds'), shadows: pick('shadows'), sheen: pick('sheen') };
}

/** Fabric texture id and intensity with defaults. */
export function fabricOf(project) {
  const f = project?.fabric ?? {};
  return {
    textureId: typeof f.textureId === 'string' ? f.textureId : FABRIC_DEFAULT.textureId,
    intensity: clamp(Number.isFinite(f.intensity) ? f.intensity : FABRIC_DEFAULT.intensity, 0, 1),
  };
}

/** Group of a region from the garment metadata ('body' when unknown). */
export function regionGroup(garment, regionId) {
  return garment?.regions?.find((meta) => meta.id === regionId)?.group ?? 'body';
}

/** Stable signature of region visibility and opacity (cache keys). */
export function coverageSignature(project, view, sheer) {
  return view.regions
    .map((region) => {
      const style = regionStyleOf(project, region.id);
      return style.visible ? style.opacity.toFixed(3) : '0';
    })
    .join(',') + (sheer ? '|sheer' : '');
}
