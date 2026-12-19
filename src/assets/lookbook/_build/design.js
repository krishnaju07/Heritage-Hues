/*
 * Plain-data builders for the sample remix designs (docs/ARCHITECTURE.md §4).
 * Each returns a complete, JSON-safe document fragment (PrintLayer, BorderStyle,
 * BorderLayer, MotifInstance, RegionStyle) so a remix is fully specified and does
 * not depend on whatever a garment's own defaults happen to be.
 */
import { LIMITS } from '@/constants';

const NORMAL_BLEND = 'source-over';

/** @param {string} motifId library motif id (§6) */
export const motifSource = (motifId) => ({ kind: 'motif', motifId });

/**
 * Print layer (§4.3).
 * @param {string} key   unique within the design; becomes 'lyr_<key>'
 * @param {string} motifId
 * @param {object} [options] any PrintLayer field; nested scatter / radial / single are merged
 */
export function printLayer(key, motifId, options = {}) {
  const { scatter, radial, single, colors = {}, ...rest } = options;
  return {
    id: `lyr_${key}`,
    name: '',
    visible: true,
    source: motifSource(motifId),
    colors: { ...colors },
    repeat: 'half-drop',
    size: LIMITS.printSize.default,
    spacingX: LIMITS.printSpacing.default,
    spacingY: LIMITS.printSpacing.default,
    rotation: 0,
    angle: 0,
    offsetX: 0,
    offsetY: 0,
    opacity: 1,
    blend: NORMAL_BLEND,
    ...rest,
    scatter: {
      seed: 1,
      density: LIMITS.scatterDensity.default,
      jitter: LIMITS.scatterJitter.default,
      randomRotation: false,
      ...scatter,
    },
    radial: {
      count: LIMITS.radialCount.default,
      rings: LIMITS.radialRings.default,
      cx: 0.5,
      cy: 0.5,
      ...radial,
    },
    single: { x: 0.5, y: 0.5, ...single },
  };
}

/**
 * One print recipe applied to several regions: each region gets its own copy with
 * ids '<look>-<region>-<n>' so layer ids stay unique across the document.
 * @param {string} look       e.g. 'l01'
 * @param {string} regionId
 * @param {Array<[string, object]>} recipe  [motifId, options] per layer, bottom → top
 */
export function printsFor(look, regionId, recipe) {
  return recipe.map(([motifId, options], index) =>
    printLayer(`${look}-${regionId}-${index + 1}`, motifId, options),
  );
}

/** RegionStyle (§4.3). */
export function regionStyle(color, prints = [], { opacity = 1, visible = true } = {}) {
  return { visible, color, opacity, prints };
}

/**
 * The same dye and print recipe on several regions (e.g. body and both sleeves).
 * @param {string} look
 * @param {string[]} regionIds
 * @param {string} color
 * @param {Array<[string, object]>} [recipe]
 * @param {{ opacity?: number, visible?: boolean }} [options]
 * @returns {Record<string, object>} RegionStyle per region id
 */
export function regionsWith(look, regionIds, color, recipe = [], options) {
  return Object.fromEntries(
    regionIds.map((id) => [id, regionStyle(color, printsFor(look, id, recipe), options)]),
  );
}

/** BorderLine; `null` colour means the line is switched off. */
export function borderLine(
  color,
  { width = LIMITS.borderLineWidth.default, inset = LIMITS.borderLineInset.default } = {},
) {
  return color
    ? { visible: true, width, color, inset }
    : { visible: false, width, color: '#b48a3c', inset };
}

/** Border layer (§4.4); `key` becomes 'lyr_<key>'. */
export function borderLayer(key, motifId, options = {}) {
  const { colors = {}, ...rest } = options;
  return {
    id: `lyr_${key}`,
    visible: true,
    mode: 'motif',
    source: motifSource(motifId),
    colors: { ...colors },
    size: LIMITS.borderMotifSize.default,
    spacing: LIMITS.borderMotifSpacing.default,
    rotation: 0,
    offset: 0,
    arrangement: 'repeat',
    opacity: 1,
    ...rest,
  };
}

/**
 * Visible BorderStyle (§4.4).
 * @param {{ width: number, background?: string|null, opacity?: number, outer?: object, inner?: object,
 *           layers?: object[], presetId?: string|null }} style
 */
export function borderStyle({
  width,
  background = null,
  opacity = 1,
  outer,
  inner,
  layers = [],
  presetId = null,
}) {
  return {
    visible: true,
    width,
    background,
    opacity,
    lines: { outer: outer ?? borderLine(null), inner: inner ?? borderLine(null) },
    layers,
    presetId,
  };
}

/** A border slot the look does not use (garment defaults must not switch it on). */
export const hiddenBorder = () => ({ visible: false });

/**
 * Individually placed motif (§4.5); `key` becomes 'mtf_<key>'.
 * @param {string} key
 * @param {string} motifId
 * @param {{ name: string, x: number, y: number, width: number, height?: number } & object} options
 */
export function placedMotif(key, motifId, { name, x, y, width, height = width, ...rest }) {
  return {
    id: `mtf_${key}`,
    name,
    source: motifSource(motifId),
    colors: {},
    x,
    y,
    width,
    height,
    rotation: 0,
    flipX: false,
    flipY: false,
    opacity: 1,
    blend: NORMAL_BLEND,
    locked: false,
    visible: true,
    groupId: null,
    clip: 'garment',
    ...rest,
  };
}
