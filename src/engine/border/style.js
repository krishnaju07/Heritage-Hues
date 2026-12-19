/*
 * BorderStyle / BorderLayer normalisation (§4.4): clamped numbers, known enums,
 * hex colours, capped layer count.
 */
import { BORDER_ARRANGEMENTS, CAPS, LIMITS } from '@/constants';
import { toFiniteNumber } from '@/utils';
import { toHex } from '../color/index.js';

const ARRANGEMENT_IDS = BORDER_ARRANGEMENTS.map((a) => a.id);
const num = (value, limit) => toFiniteNumber(value, limit.default, limit.min, limit.max);
const DEFAULT_LINE_COLOR = '#a8823f';

function normalizeLine(line) {
  if (!line || typeof line !== 'object') {
    return { visible: false, width: LIMITS.borderLineWidth.default, color: DEFAULT_LINE_COLOR, inset: 0 };
  }
  return {
    visible: line.visible !== false,
    width: num(line.width, LIMITS.borderLineWidth),
    color: toHex(line.color) ?? DEFAULT_LINE_COLOR,
    inset: num(line.inset, LIMITS.borderLineInset),
  };
}

/** @param {object} layer BorderLayer */
export function normalizeBorderLayer(layer) {
  const l = layer && typeof layer === 'object' ? layer : {};
  return {
    id: typeof l.id === 'string' ? l.id : '',
    visible: l.visible !== false,
    mode: l.mode === 'strip' ? 'strip' : 'motif',
    source: l.source ?? null,
    colors: l.colors && typeof l.colors === 'object' ? l.colors : {},
    size: num(l.size, LIMITS.borderMotifSize),
    spacing: num(l.spacing, LIMITS.borderMotifSpacing),
    rotation: num(l.rotation, LIMITS.printRotation),
    offset: num(l.offset, LIMITS.borderMotifOffset),
    arrangement: ARRANGEMENT_IDS.includes(l.arrangement) ? l.arrangement : 'repeat',
    opacity: num(l.opacity, LIMITS.opacity),
  };
}

/** @param {object} style BorderStyle */
export function normalizeBorderStyle(style) {
  const s = style && typeof style === 'object' ? style : {};
  return {
    visible: s.visible !== false,
    width: num(s.width, LIMITS.borderWidth),
    background: toHex(s.background),
    opacity: num(s.opacity, LIMITS.opacity),
    lines: { outer: normalizeLine(s.lines?.outer), inner: normalizeLine(s.lines?.inner) },
    layers: (Array.isArray(s.layers) ? s.layers : []).slice(0, CAPS.borderLayers).map(normalizeBorderLayer),
  };
}
