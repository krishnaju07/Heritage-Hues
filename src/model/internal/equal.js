/**
 * Structural equality for JSON documents (plain objects, arrays, primitives).
 * Operations use it to return the same reference for no-op edits, which keeps
 * history clean and lets React skip renders.
 * @param {unknown} a
 * @param {unknown} b
 * @param {Set<string>} [ignoreKeys] object keys skipped at every depth (e.g. 'id')
 * @returns {boolean}
 */
export function isDeepEqual(a, b, ignoreKeys) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) if (!isDeepEqual(a[i], b[i], ignoreKeys)) return false;
    return true;
  }
  const keep = (key) => !ignoreKeys || !ignoreKeys.has(key);
  const keysA = Object.keys(a).filter(keep);
  const keysB = Object.keys(b).filter(keep);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.hasOwn(b, key) || !isDeepEqual(a[key], b[key], ignoreKeys)) return false;
  }
  return true;
}
