/*
 * Builders for a garment's "original" design (GarmentDefaults, §5). They spell
 * out complete PrintLayer / BorderStyle values (minus ids, which the model
 * factories assign) so a new project looks exactly like the garment's plate and
 * every number sits inside LIMITS.
 */
import { LIMITS } from '@/constants';

/** @param {string} motifId library motif id (§6) */
export const motif = (motifId) => ({ kind: 'motif', motifId });

/**
 * A print layer for a region.
 * @param {string} motifId
 * @param {object} [options] any PrintLayer field
 */
export function print(motifId, options = {}) {
  const { scatter, radial, single, ...rest } = options;
  return {
    visible: true,
    source: motif(motifId),
    colors: {},
    repeat: 'half-drop',
    size: LIMITS.printSize.default,
    spacingX: LIMITS.printSpacing.default,
    spacingY: LIMITS.printSpacing.default,
    rotation: 0,
    angle: 0,
    offsetX: 0,
    offsetY: 0,
    opacity: 1,
    blend: 'source-over',
    ...rest,
    scatter: {
      seed: 7,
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
 * A region's default style.
 * @param {string} color base dye
 * @param {object[]} [prints]
 * @param {{ opacity?: number }} [options]
 */
export function dyed(color, prints = [], { opacity = 1 } = {}) {
  return { visible: true, color, opacity, prints };
}

/** Edge line of a border band. */
export function edgeLine(color, { width = 2, inset = 3, visible = true } = {}) {
  return { visible, width, color, inset };
}

/**
 * A decorative layer inside a border band.
 * @param {string} motifId
 * @param {object} [options] any BorderLayer field
 */
export function borderMotif(motifId, options = {}) {
  return {
    visible: true,
    mode: 'motif',
    source: motif(motifId),
    colors: {},
    size: LIMITS.borderMotifSize.default,
    spacing: LIMITS.borderMotifSpacing.default,
    rotation: 0,
    offset: 0,
    arrangement: 'repeat',
    opacity: 1,
    ...options,
  };
}

/**
 * A border style.
 * @param {object} options
 * @param {number} [options.width]
 * @param {string|null} [options.background]
 * @param {string|null} [options.line]   colour of both edge lines (null = no lines)
 * @param {object[]} [options.layers]
 * @param {boolean} [options.visible]
 */
export function border({
  width = LIMITS.borderWidth.default,
  background = null,
  line = null,
  lineWidth = 2,
  layers = [],
  visible = true,
  opacity = 1,
} = {}) {
  const lines = line
    ? { outer: edgeLine(line, { width: lineWidth }), inner: edgeLine(line, { width: lineWidth }) }
    : {
        outer: edgeLine('#c9a24a', { visible: false }),
        inner: edgeLine('#c9a24a', { visible: false }),
      };
  return { visible, width, background, opacity, lines, layers, presetId: null };
}
