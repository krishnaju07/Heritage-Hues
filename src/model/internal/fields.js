/*
 * Field-level normalisers shared by factories, operations and validation.
 * Every reader is strict about types (no implicit coercion of null, arrays or
 * booleans into numbers) and reads only own properties, so prototype keys in
 * untrusted data are never followed.
 */
import { clamp, isValidId, sanitizeMultiline, sanitizeText } from '@/utils';

/** Keys that must never be read from or written into untrusted records. */
const POLLUTING_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Plain object (not an array, not a class instance such as Date or Map). */
export function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** Own property of a plain object, or undefined. Never walks the prototype chain. */
export function readOwn(record, key) {
  if (!isPlainObject(record) || POLLUTING_KEYS.has(key)) return undefined;
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

/** True when `key` is a safe record key (catalogue ids, region ids, slot ids). */
export function isSafeKey(key) {
  return typeof key === 'string' && key.length > 0 && key.length <= 80 && !POLLUTING_KEYS.has(key);
}

/** Catalogue ids (garments, motifs, presets, textures): kebab-case, bounded. */
const CATALOG_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
export function isCatalogId(value) {
  return typeof value === 'string' && CATALOG_ID.test(value) && !POLLUTING_KEYS.has(value);
}

/**
 * Finite number clamped to [min, max]; anything that is not a finite number
 * (NaN, Infinity, strings, null, booleans) yields the fallback.
 */
export function readNumber(value, fallback, min = -Infinity, max = Infinity) {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;
}

/** readNumber against a LIMITS entry ({ min, max, default }). */
export function readLimit(value, limit, fallback = limit.default) {
  return readNumber(value, fallback, limit.min, limit.max);
}

/** Integer variant of readNumber (rounded, then clamped). */
export function readInteger(value, fallback, min = -Infinity, max = Infinity) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return clamp(Math.round(value), min, max);
}

export function readBoolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

/** One of the allowed string values, or the fallback. */
export function readEnum(value, allowed, fallback) {
  return typeof value === 'string' && allowed.includes(value) ? value : fallback;
}

// Very long strings are cut before sanitising so hostile 10 MB values cost
// almost nothing; the slack keeps whitespace collapsing honest.
const precut = (value, maxLength) =>
  value.length > maxLength * 4 + 256 ? value.slice(0, maxLength * 4 + 256) : value;

/** Single-line user text: control characters stripped, whitespace collapsed, capped. */
export function readText(value, maxLength, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return sanitizeText(precut(value, maxLength), maxLength);
}

/** Multi-line user text (descriptions, notes). */
export function readMultiline(value, maxLength, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return sanitizeMultiline(precut(value, maxLength), maxLength);
}

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** '#abc' or '#aabbcc' (any case). */
export function isHexColor(value) {
  return typeof value === 'string' && value.length <= 7 && HEX_COLOR.test(value);
}

/** Canonical lowercase '#rrggbb', or null when the value is not a hex colour. */
export function normalizeHexColor(value) {
  if (typeof value !== 'string' || value.length > 16) return null;
  const trimmed = value.trim();
  if (!isHexColor(trimmed)) return null;
  const hex = trimmed.slice(1).toLowerCase();
  return `#${hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex}`;
}

export function readColor(value, fallback) {
  return normalizeHexColor(value) ?? fallback;
}

/** Hex colour, explicit null, or the fallback (for "transparent" capable fields). */
export function readNullableColor(value, fallback) {
  if (value === null) return null;
  return normalizeHexColor(value) ?? fallback;
}

/** Prefixed id such as 'prj_…' (see utils/ids ID_PATTERN). */
export function isIdWithPrefix(value, prefix) {
  return isValidId(value) && value.startsWith(`${prefix}_`);
}

/** ISO timestamp normalised through Date, or the fallback. */
export function readIsoDate(value, fallback) {
  if (typeof value !== 'string' || value.length > 40) return fallback;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return fallback;
  const date = new Date(ms);
  return Number.isFinite(date.getTime()) ? date.toISOString() : fallback;
}

/**
 * Bounded scan of an untrusted array: at most `scanLimit` entries are looked
 * at, so a million-entry array cannot stall validation.
 */
export function boundedEntries(value, scanLimit) {
  if (!Array.isArray(value)) return [];
  return value.length > scanLimit ? value.slice(0, scanLimit) : value;
}
