import { BLEND_IDS, LIMITS } from '@/constants';
import { normalizeAngle } from '@/utils';
import { garmentHasRegion, lookupMotif } from '../catalog.js';
import { MOTIF_BOUNDS, motifInstanceDefaults } from '../defaults.js';
import {
  isIdWithPrefix,
  isPlainObject,
  readBoolean,
  readEnum,
  readLimit,
  readNumber,
  readOwn,
  readText,
} from '../internal/fields.js';
import { normalizeSlotColors, normalizeSource } from './source.js';

/** Display names of motifs, uploads and saved motifs. */
export const NAME_LENGTH = 60;

/** 'garment' | 'none' | a region id of the context garment. */
function readClip(value, fallback, garment) {
  if (value === 'garment' || value === 'none') return value;
  if (garment && garmentHasRegion(garment, value)) return value;
  if (fallback === 'garment' || fallback === 'none') return fallback;
  return garment && garmentHasRegion(garment, fallback) ? fallback : 'garment';
}

/** Default display name for a source: the library motif's name when known. */
export function defaultMotifName(source, fallback = 'Motif') {
  if (source?.kind === 'motif') return lookupMotif(source.motifId)?.name ?? fallback;
  return fallback;
}

/**
 * Normalise a MotifInstance. Null when it is not an object or, in strict mode,
 * when its source is unknown.
 * @returns {object|null} MotifInstance
 */
export function normalizeMotifInstance(
  input,
  ctx,
  { base = motifInstanceDefaults(), path = 'motif' } = {},
) {
  if (!isPlainObject(input)) {
    ctx.report(path, 'not an object, dropped');
    return null;
  }
  const read = (key) => readOwn(input, key);
  const source = normalizeSource(read('source'), ctx) ?? (ctx.strict ? null : base.source);
  if (!source) {
    ctx.report(path, 'unknown or unsafe source, motif dropped');
    return null;
  }
  const rotation = readNumber(read('rotation'), base.rotation);
  const groupId = read('groupId');
  const name = readText(read('name'), NAME_LENGTH);
  return {
    id: ctx.claimId(read('id'), 'mtf', `${path}.id`),
    name: name || (Object.hasOwn(input, 'name') ? base.name : defaultMotifName(source, base.name)),
    source,
    colors: Object.hasOwn(input, 'colors')
      ? normalizeSlotColors(read('colors'))
      : { ...base.colors },
    x: readNumber(read('x'), base.x, MOTIF_BOUNDS.minX, MOTIF_BOUNDS.maxX),
    y: readNumber(read('y'), base.y, MOTIF_BOUNDS.minY, MOTIF_BOUNDS.maxY),
    width: readLimit(read('width'), LIMITS.motifSize, base.width),
    height: readLimit(read('height'), LIMITS.motifSize, base.height),
    rotation: normalizeAngle(rotation),
    flipX: readBoolean(read('flipX'), base.flipX),
    flipY: readBoolean(read('flipY'), base.flipY),
    opacity: readLimit(read('opacity'), LIMITS.opacity, base.opacity),
    blend: readEnum(read('blend'), BLEND_IDS, base.blend),
    locked: readBoolean(read('locked'), base.locked),
    visible: readBoolean(read('visible'), base.visible),
    groupId: groupId === null || isIdWithPrefix(groupId, 'grp') ? (groupId ?? null) : base.groupId,
    clip: readClip(read('clip'), base.clip, ctx.garment),
  };
}
