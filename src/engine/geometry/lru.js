/**
 * Small least-recently-used cache shared by the engine (paths, tiles, images).
 * Map insertion order doubles as recency order: a hit re-inserts the key at the end.
 *
 * @template V
 * @param {number} limit maximum number of entries kept (>= 1)
 * @param {{ onEvict?: (key: string, value: V) => void }} [options]
 */
export function createLruCache(limit, { onEvict } = {}) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('LRU limit must be a positive integer');
  /** @type {Map<string, V>} */
  const map = new Map();

  return {
    /** @param {string} key */
    get(key) {
      if (!map.has(key)) return undefined;
      const value = map.get(key);
      map.delete(key);
      map.set(key, value);
      return value;
    },
    /** Read without touching recency. @param {string} key */
    peek(key) {
      return map.get(key);
    },
    /** @param {string} key */
    has(key) {
      return map.has(key);
    },
    /** @param {string} key @param {V} value */
    set(key, value) {
      if (map.has(key)) map.delete(key);
      map.set(key, value);
      while (map.size > limit) {
        const oldest = map.keys().next().value;
        const evicted = map.get(oldest);
        map.delete(oldest);
        onEvict?.(oldest, evicted);
      }
      return value;
    },
    /** @param {string} key */
    delete(key) {
      return map.delete(key);
    },
    clear() {
      map.clear();
    },
    get size() {
      return map.size;
    },
    keys() {
      return map.keys();
    },
  };
}
