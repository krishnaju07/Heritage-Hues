/*
 * Border preset builders: complete BorderStyle objects (docs/ARCHITECTURE.md §4.4) from a compact
 * description. Defaults come from LIMITS so presets and sliders agree.
 */
import { LIMITS } from '@/constants';

/** @typedef {{ visible: boolean, width: number, color: string, inset: number }} BorderLine */

/** Edge line; pass false for a hidden line. */
export function edgeLine(color, width = LIMITS.borderLineWidth.default, inset = LIMITS.borderLineInset.default) {
  if (color === false) return { visible: false, width: LIMITS.borderLineWidth.default, color: '#000000', inset: 0 };
  return { visible: true, width, color, inset };
}

/**
 * One decorative layer of motifs laid along the band.
 * @param {string} presetId  used to derive a stable layer id
 * @param {number} index
 * @param {string} motifId
 * @param {object} [options]
 */
export function borderLayer(presetId, index, motifId, options = {}) {
  return {
    id: `lyr_${presetId}-${index + 1}`,
    visible: true,
    mode: options.mode ?? 'motif',
    source: { kind: 'motif', motifId },
    colors: { ...(options.colors ?? {}) },
    size: options.size ?? LIMITS.borderMotifSize.default,
    spacing: options.spacing ?? LIMITS.borderMotifSpacing.default,
    rotation: options.rotation ?? 0,
    offset: options.offset ?? LIMITS.borderMotifOffset.default,
    arrangement: options.arrangement ?? 'repeat',
    opacity: options.opacity ?? 1,
  };
}

/**
 * A border preset: { id, name, family, description, style } with a complete style.
 * @param {{ id: string, name: string, family: 'ajrakh'|'kalamkari'|'classic', description: string,
 *   width: number, background: string|null, outer: BorderLine, inner: BorderLine,
 *   layers: Array<[string, object?]> }} spec   layers: [motifId, options]
 */
export function borderPreset(spec) {
  const { id, name, family, description, width, background, outer, inner, layers, opacity = 1 } = spec;
  return {
    id,
    name,
    family,
    description,
    style: {
      width,
      background,
      opacity,
      lines: { outer, inner },
      layers: layers.map(([motifId, options], i) => borderLayer(id, i, motifId, options)),
      presetId: id,
    },
  };
}
