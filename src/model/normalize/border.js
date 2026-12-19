import { BORDER_ARRANGEMENTS, CAPS, LIMITS } from '@/constants';
import { borderLayerDefaults, borderLineDefaults, borderStyleDefaults } from '../defaults.js';
import {
  boundedEntries,
  isCatalogId,
  isPlainObject,
  readBoolean,
  readColor,
  readEnum,
  readLimit,
  readNullableColor,
  readOwn,
} from '../internal/fields.js';
import { normalizeSlotColors, normalizeSource } from './source.js';

const ARRANGEMENT_IDS = BORDER_ARRANGEMENTS.map((a) => a.id);
const LAYER_MODES = ['motif', 'strip'];

/** Normalise a BorderLine ({ visible, width, color, inset }). */
export function normalizeBorderLine(input, base = borderLineDefaults()) {
  const read = (key) => readOwn(input, key);
  return {
    visible: readBoolean(read('visible'), base.visible),
    width: readLimit(read('width'), LIMITS.borderLineWidth, base.width),
    color: readColor(read('color'), base.color),
    inset: readLimit(read('inset'), LIMITS.borderLineInset, base.inset),
  };
}

/**
 * Normalise one border layer; null (dropped) when it is not an object or, in
 * strict mode, when its source is unknown.
 * @returns {object|null} BorderLayer
 */
export function normalizeBorderLayer(
  input,
  ctx,
  { base = borderLayerDefaults(), path = 'borderLayer' } = {},
) {
  if (!isPlainObject(input)) {
    ctx.report(path, 'not an object, dropped');
    return null;
  }
  const read = (key) => readOwn(input, key);
  const source = normalizeSource(read('source'), ctx) ?? (ctx.strict ? null : base.source);
  if (!source) {
    ctx.report(path, 'unknown or unsafe source, layer dropped');
    return null;
  }
  return {
    id: ctx.claimId(read('id'), 'lyr', `${path}.id`),
    visible: readBoolean(read('visible'), base.visible),
    mode: readEnum(read('mode'), LAYER_MODES, base.mode),
    source,
    colors: Object.hasOwn(input, 'colors')
      ? normalizeSlotColors(read('colors'))
      : { ...base.colors },
    size: readLimit(read('size'), LIMITS.borderMotifSize, base.size),
    spacing: readLimit(read('spacing'), LIMITS.borderMotifSpacing, base.spacing),
    rotation: readLimit(read('rotation'), LIMITS.printRotation, base.rotation),
    offset: readLimit(read('offset'), LIMITS.borderMotifOffset, base.offset),
    arrangement: readEnum(read('arrangement'), ARRANGEMENT_IDS, base.arrangement),
    opacity: readLimit(read('opacity'), LIMITS.opacity, base.opacity),
  };
}

/** Normalise a list of border layers (dropped entries, cap CAPS.borderLayers). */
export function normalizeBorderLayers(input, ctx, path) {
  const cap = CAPS.borderLayers;
  const entries = boundedEntries(input, cap * 8);
  if (Array.isArray(input) && input.length > entries.length)
    ctx.report(path, 'oversized list truncated');
  const layers = [];
  for (let i = 0; i < entries.length && layers.length < cap; i += 1) {
    const layer = normalizeBorderLayer(entries[i], ctx, { path: `${path}[${i}]` });
    if (layer) layers.push(layer);
  }
  if (entries.length > cap && layers.length === cap) ctx.report(path, `capped at ${cap} layers`);
  return layers;
}

/**
 * Normalise a BorderStyle. `base` gives fallbacks (defaults, garment default or current style).
 * @returns {object} BorderStyle
 */
export function normalizeBorderStyle(
  input,
  ctx,
  { base = borderStyleDefaults(), path = 'border' } = {},
) {
  const record = isPlainObject(input) ? input : {};
  if (!isPlainObject(input)) ctx.report(path, 'not an object, defaults applied');
  const read = (key) => readOwn(record, key);
  const lines = read('lines');
  const layers = read('layers');
  if (layers !== undefined && !Array.isArray(layers))
    ctx.report(`${path}.layers`, 'not a list, ignored');
  const presetId = read('presetId');
  return {
    visible: readBoolean(read('visible'), base.visible),
    width: readLimit(read('width'), LIMITS.borderWidth, base.width),
    background: readNullableColor(read('background'), base.background),
    opacity: readLimit(read('opacity'), LIMITS.opacity, base.opacity),
    lines: {
      outer: normalizeBorderLine(readOwn(lines, 'outer'), base.lines.outer),
      inner: normalizeBorderLine(readOwn(lines, 'inner'), base.lines.inner),
    },
    layers: Array.isArray(layers)
      ? normalizeBorderLayers(layers, ctx, `${path}.layers`)
      : base.layers,
    presetId: presetId === null || isCatalogId(presetId) ? (presetId ?? null) : base.presetId,
  };
}
