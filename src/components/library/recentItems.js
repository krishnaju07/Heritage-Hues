/*
 * "Recently used" row: small list of library entry references, newest first.
 * Stored in localStorage, so every read is validated.
 */

export const RECENT_LIMIT = 12;
/** Kept separate from the project so it follows the visitor across designs. */
export const RECENT_STORAGE_KEY = 'hues:library-recent';

const RECENT_TYPES = new Set(['motif', 'asset', 'saved', 'print', 'border', 'texture']);
const SAFE_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;

/** @typedef {{ type: 'motif'|'asset'|'saved'|'print'|'border'|'texture', id: string }} RecentRef */

/** @param {unknown} value */
export function isRecentRef(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    RECENT_TYPES.has(/** @type {any} */ (value).type) &&
    typeof (/** @type {any} */ (value).id) === 'string' &&
    SAFE_ID.test(/** @type {any} */ (value).id)
  );
}

/** Keep only well-formed, unique refs, capped. Used as the storage validator. */
export function sanitizeRecent(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const ref of value) {
    if (!isRecentRef(ref)) continue;
    const key = `${ref.type}:${ref.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ type: ref.type, id: ref.id });
    if (out.length >= RECENT_LIMIT) break;
  }
  return out;
}

/**
 * Move `ref` to the front (adding it if new), capped at RECENT_LIMIT.
 * Returns the same array when `ref` is already first or invalid.
 * @param {RecentRef[]} list
 * @param {RecentRef} ref
 */
export function pushRecent(list, ref) {
  if (!isRecentRef(ref)) return list;
  if (list[0]?.type === ref.type && list[0]?.id === ref.id) return list;
  const rest = list.filter((r) => !(r.type === ref.type && r.id === ref.id));
  return [{ type: ref.type, id: ref.id }, ...rest].slice(0, RECENT_LIMIT);
}

/**
 * Resolve refs against the search index, dropping ones that no longer exist
 * (a deleted upload, a renamed preset).
 * @param {RecentRef[]} list
 * @param {Map<string, import('./librarySearch.js').LibraryEntry>} byKey
 */
export function resolveRecent(list, byKey) {
  return list.map((r) => byKey.get(`${r.type}:${r.id}`)).filter(Boolean);
}
