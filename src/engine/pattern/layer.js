/*
 * Print layer input normalisation. Documents are validated by the model, but
 * the engine still clamps every number it loops over, so a bad value can never
 * turn into an endless loop or a giant canvas.
 */
import { BLEND_IDS, LIMITS, REPEAT_IDS, REPEAT_TYPES } from '@/constants';
import { toFiniteNumber } from '@/utils';

const TILING = new Set(REPEAT_TYPES.filter((r) => r.tiling).map((r) => r.id));

/** @param {string} repeat */
export function isTilingRepeat(repeat) {
  return TILING.has(repeat);
}

const num = (value, limit) => toFiniteNumber(value, limit.default, limit.min, limit.max);
const unit = (value, fallback) => toFiniteNumber(value, fallback, 0, 1);

/**
 * A complete, clamped copy of a PrintLayer (§4.3) with defaults for anything missing.
 * @param {object} layer
 */
export function normalizePrintLayer(layer) {
  const l = layer && typeof layer === 'object' ? layer : {};
  const scatter = l.scatter ?? {};
  const radial = l.radial ?? {};
  const single = l.single ?? {};
  return {
    visible: l.visible !== false,
    repeat: REPEAT_IDS.includes(l.repeat) ? l.repeat : 'grid',
    size: num(l.size, LIMITS.printSize),
    spacingX: num(l.spacingX, LIMITS.printSpacing),
    spacingY: num(l.spacingY, LIMITS.printSpacing),
    rotation: num(l.rotation, LIMITS.printRotation),
    angle: num(l.angle, LIMITS.printAngle),
    offsetX: num(l.offsetX, LIMITS.printOffset),
    offsetY: num(l.offsetY, LIMITS.printOffset),
    opacity: num(l.opacity, LIMITS.opacity),
    blend: BLEND_IDS.includes(l.blend) ? l.blend : 'source-over',
    scatter: {
      seed: Math.floor(toFiniteNumber(scatter.seed, 1, -2147483648, 2147483647)),
      density: num(scatter.density, LIMITS.scatterDensity),
      jitter: num(scatter.jitter, LIMITS.scatterJitter),
      randomRotation: scatter.randomRotation === true,
    },
    radial: {
      count: Math.round(num(radial.count, LIMITS.radialCount)),
      rings: Math.round(num(radial.rings, LIMITS.radialRings)),
      cx: unit(radial.cx, 0.5),
      cy: unit(radial.cy, 0.5),
    },
    single: { x: unit(single.x, 0.5), y: unit(single.y, 0.5) },
  };
}

/**
 * Motif box for a long side and aspect (width / height).
 * @returns {[number, number]} [width, height]
 */
export function motifBox(size, aspect = 1) {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  return a >= 1 ? [size, size / a] : [size * a, size];
}

/** Width / height of a drawable image; 1 when unknown. */
export function imageAspect(image) {
  const w = Number(image?.width);
  const h = Number(image?.height);
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0 ? w / h : 1;
}

/** @param {unknown} bounds */
export function isValidBounds(bounds) {
  return (
    Boolean(bounds) &&
    ['x', 'y', 'width', 'height'].every((k) => Number.isFinite(bounds[k])) &&
    bounds.width > 0 &&
    bounds.height > 0
  );
}
