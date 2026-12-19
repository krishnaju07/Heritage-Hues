/*
 * Document defaults that are not limits (limits live in @/constants). Kept in
 * one place so factories, reset operations and validation agree.
 */
import { ARTBOARD, LIMITS } from '@/constants';

/** Library motif used when a new print / border layer is created without a source. */
export const DEFAULT_MOTIF_ID = 'ajrakh-eight-point-star';

/** Ivory cotton base for regions a garment leaves undefined. */
export const DEFAULT_REGION_COLOR = '#efe7da';

/** Antique gold for border edge lines. */
export const DEFAULT_LINE_COLOR = '#b48a3c';

export const DEFAULT_REPEAT = 'half-drop';
export const DEFAULT_BLEND = 'source-over';

/** Offset applied to duplicated and pasted motifs (garment units). */
export const DUPLICATE_OFFSET = 24;

/** Placed motifs may sit partly off the artboard, but not arbitrarily far away. */
export const MOTIF_BOUNDS = Object.freeze({
  minX: -ARTBOARD.width,
  maxX: ARTBOARD.width * 2,
  minY: -ARTBOARD.height,
  maxY: ARTBOARD.height * 2,
});

/** Scatter seeds are 31-bit unsigned integers (deterministic PRNG input). */
export const SEED_MAX = 2 ** 31 - 1;

export const STAGE_DEFAULT = Object.freeze({ background: 'ivory', color: null, shadow: true });

/** Longest custom print-layer name; '' means "show the artwork's name". */
export const LAYER_NAME_LENGTH = 40;

/** Fresh copy of the print-layer defaults (nested objects are new each call). */
export function printLayerDefaults() {
  return {
    name: '',
    visible: true,
    source: { kind: 'motif', motifId: DEFAULT_MOTIF_ID },
    colors: {},
    repeat: DEFAULT_REPEAT,
    size: LIMITS.printSize.default,
    spacingX: LIMITS.printSpacing.default,
    spacingY: LIMITS.printSpacing.default,
    rotation: LIMITS.printRotation.default,
    angle: LIMITS.printAngle.default,
    offsetX: LIMITS.printOffset.default,
    offsetY: LIMITS.printOffset.default,
    opacity: LIMITS.opacity.default,
    blend: DEFAULT_BLEND,
    scatter: {
      seed: 1,
      density: LIMITS.scatterDensity.default,
      jitter: LIMITS.scatterJitter.default,
      randomRotation: false,
    },
    radial: {
      count: LIMITS.radialCount.default,
      rings: LIMITS.radialRings.default,
      cx: 0.5,
      cy: 0.5,
    },
    single: { x: 0.5, y: 0.5 },
  };
}

export function borderLineDefaults() {
  return {
    visible: true,
    width: LIMITS.borderLineWidth.default,
    color: DEFAULT_LINE_COLOR,
    inset: LIMITS.borderLineInset.default,
  };
}

export function borderLayerDefaults() {
  return {
    visible: true,
    mode: 'motif',
    source: { kind: 'motif', motifId: DEFAULT_MOTIF_ID },
    colors: {},
    size: LIMITS.borderMotifSize.default,
    spacing: LIMITS.borderMotifSpacing.default,
    rotation: 0,
    offset: LIMITS.borderMotifOffset.default,
    arrangement: 'repeat',
    opacity: LIMITS.opacity.default,
  };
}

export function borderStyleDefaults() {
  return {
    visible: false,
    width: LIMITS.borderWidth.default,
    background: null,
    opacity: LIMITS.opacity.default,
    lines: { outer: borderLineDefaults(), inner: borderLineDefaults() },
    layers: [],
    presetId: null,
  };
}

export function regionStyleDefaults() {
  return {
    visible: true,
    color: DEFAULT_REGION_COLOR,
    opacity: LIMITS.regionOpacity.default,
    prints: [],
  };
}

export function motifInstanceDefaults() {
  const size = LIMITS.motifSize.default;
  return {
    name: 'Motif',
    source: { kind: 'motif', motifId: DEFAULT_MOTIF_ID },
    colors: {},
    x: ARTBOARD.width / 2,
    y: ARTBOARD.height / 2,
    width: size,
    height: size,
    rotation: 0,
    flipX: false,
    flipY: false,
    opacity: LIMITS.opacity.default,
    blend: DEFAULT_BLEND,
    locked: false,
    visible: true,
    groupId: null,
    clip: 'garment',
  };
}
