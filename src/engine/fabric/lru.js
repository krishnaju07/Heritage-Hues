/**
 * Small least-recently-used cache keyed by strings.
 *
 * Bounded by entry count and, optionally, by a cost budget (for example the
 * pixel count of cached canvases), so large exports cannot pin memory.
 *
 * @template V
 * @param {{ max?: number, maxCost?: number, costOf?: (value: V) => number }} [options]
 */
export function createLru({ max = 32, maxCost = Infinity, costOf = () => 1 } = {}) {
  /** @type {Map<string, { value: V, cost: number }>} */
  const entries = new Map();
  let totalCost = 0;

  function evict() {
    while (entries.size > max || (totalCost > maxCost && entries.size > 1)) {
      const oldestKey = entries.keys().next().value;
      totalCost -= entries.get(oldestKey).cost;
      entries.delete(oldestKey);
    }
  }

  return {
    /** @param {string} key @returns {V | undefined} */
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      entries.delete(key);
      entries.set(key, entry);
      return entry.value;
    },
    /** @param {string} key @param {V} value @returns {V} */
    set(key, value) {
      const previous = entries.get(key);
      if (previous) {
        totalCost -= previous.cost;
        entries.delete(key);
      }
      const cost = Math.max(0, Number(costOf(value)) || 0);
      entries.set(key, { value, cost });
      totalCost += cost;
      evict();
      return value;
    },
    has: (key) => entries.has(key),
    delete(key) {
      const entry = entries.get(key);
      if (!entry) return false;
      totalCost -= entry.cost;
      return entries.delete(key);
    },
    clear() {
      entries.clear();
      totalCost = 0;
    },
    get size() {
      return entries.size;
    },
    get cost() {
      return totalCost;
    },
  };
}

/** Pixel cost of a canvas-like value (for cost-bounded caches). */
export function canvasCost(value) {
  if (!value) return 0;
  const target = value.canvas ?? value;
  return (target.width || 0) * (target.height || 0);
}
