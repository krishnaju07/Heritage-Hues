import { BLEND_IDS, CAPS, LIMITS, REPEAT_IDS } from '@/constants';
import {
  LAYER_NAME_LENGTH,
  printLayerDefaults,
  regionStyleDefaults,
  SEED_MAX,
} from '../defaults.js';
import {
  boundedEntries,
  isPlainObject,
  readBoolean,
  readColor,
  readEnum,
  readInteger,
  readLimit,
  readNumber,
  readOwn,
  readText,
} from '../internal/fields.js';
import { normalizeSlotColors, normalizeSource } from './source.js';

const unit = (value, fallback) => readNumber(value, fallback, 0, 1);

/**
 * Normalise one print layer.
 * `base` supplies the fallback for every field that is missing or invalid:
 * the defaults when creating, the current layer when applying a patch.
 * In strict (validation) mode a layer whose source is unknown is dropped (null).
 * @param {unknown} input
 * @param {ReturnType<import('../internal/context.js').createContext>} ctx
 * @param {{ base?: object, path?: string }} [options]
 * @returns {object|null} PrintLayer
 */
export function normalizePrintLayer(
  input,
  ctx,
  { base = printLayerDefaults(), path = 'print' } = {},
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
  const scatterIn = read('scatter');
  const radialIn = read('radial');
  const singleIn = read('single');
  const pick = (record, key) => readOwn(record, key);
  return {
    id: ctx.claimId(read('id'), 'lyr', `${path}.id`),
    // Optional label ('' shows the artwork's name); a non-string keeps the current one.
    name: readText(read('name'), LAYER_NAME_LENGTH, base.name ?? ''),
    visible: readBoolean(read('visible'), base.visible),
    source,
    colors: Object.hasOwn(input, 'colors')
      ? normalizeSlotColors(read('colors'))
      : { ...base.colors },
    repeat: readEnum(read('repeat'), REPEAT_IDS, base.repeat),
    size: readLimit(read('size'), LIMITS.printSize, base.size),
    spacingX: readLimit(read('spacingX'), LIMITS.printSpacing, base.spacingX),
    spacingY: readLimit(read('spacingY'), LIMITS.printSpacing, base.spacingY),
    rotation: readLimit(read('rotation'), LIMITS.printRotation, base.rotation),
    angle: readLimit(read('angle'), LIMITS.printAngle, base.angle),
    offsetX: readLimit(read('offsetX'), LIMITS.printOffset, base.offsetX),
    offsetY: readLimit(read('offsetY'), LIMITS.printOffset, base.offsetY),
    opacity: readLimit(read('opacity'), LIMITS.opacity, base.opacity),
    blend: readEnum(read('blend'), BLEND_IDS, base.blend),
    scatter: {
      seed: readInteger(pick(scatterIn, 'seed'), base.scatter.seed, 0, SEED_MAX),
      density: readLimit(pick(scatterIn, 'density'), LIMITS.scatterDensity, base.scatter.density),
      jitter: readLimit(pick(scatterIn, 'jitter'), LIMITS.scatterJitter, base.scatter.jitter),
      randomRotation: readBoolean(pick(scatterIn, 'randomRotation'), base.scatter.randomRotation),
    },
    radial: {
      count: readInteger(
        pick(radialIn, 'count'),
        base.radial.count,
        LIMITS.radialCount.min,
        LIMITS.radialCount.max,
      ),
      rings: readInteger(
        pick(radialIn, 'rings'),
        base.radial.rings,
        LIMITS.radialRings.min,
        LIMITS.radialRings.max,
      ),
      cx: unit(pick(radialIn, 'cx'), base.radial.cx),
      cy: unit(pick(radialIn, 'cy'), base.radial.cy),
    },
    single: {
      x: unit(pick(singleIn, 'x'), base.single.x),
      y: unit(pick(singleIn, 'y'), base.single.y),
    },
  };
}

/**
 * Normalise a list of print layers: invalid entries dropped, capped to
 * CAPS.printLayersPerRegion, scan bounded for hostile arrays.
 */
export function normalizePrintLayers(input, ctx, path) {
  const cap = CAPS.printLayersPerRegion;
  const entries = boundedEntries(input, cap * 8);
  if (Array.isArray(input) && input.length > entries.length)
    ctx.report(path, 'oversized list truncated');
  const layers = [];
  for (let i = 0; i < entries.length && layers.length < cap; i += 1) {
    const layer = normalizePrintLayer(entries[i], ctx, { path: `${path}[${i}]` });
    if (layer) layers.push(layer);
  }
  if (entries.length > cap && layers.length === cap) ctx.report(path, `capped at ${cap} layers`);
  return layers;
}

/**
 * Normalise a RegionStyle. `base` gives fallbacks (defaults, garment default or current style).
 * @returns {object} RegionStyle
 */
export function normalizeRegionStyle(
  input,
  ctx,
  { base = regionStyleDefaults(), path = 'region' } = {},
) {
  const record = isPlainObject(input) ? input : {};
  if (!isPlainObject(input)) ctx.report(path, 'not an object, defaults applied');
  const prints = readOwn(record, 'prints');
  if (prints !== undefined && !Array.isArray(prints))
    ctx.report(`${path}.prints`, 'not a list, ignored');
  return {
    visible: readBoolean(readOwn(record, 'visible'), base.visible),
    color: readColor(readOwn(record, 'color'), base.color),
    opacity: readLimit(readOwn(record, 'opacity'), LIMITS.regionOpacity, base.opacity),
    prints: Array.isArray(prints)
      ? normalizePrintLayers(prints, ctx, `${path}.prints`)
      : base.prints,
  };
}
