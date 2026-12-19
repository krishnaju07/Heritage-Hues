/*
 * Small LRU for library thumbnails (data URLs). Rendering a border strip or a
 * print tile costs a few milliseconds each; the panel re-mounts tiles on every
 * tab switch, so results are kept by a stable key and concurrent requests for
 * the same key share one promise.
 */

const DEFAULT_LIMIT = 300;

/**
 * @param {number} [limit]
 */
export function createThumbCache(limit = DEFAULT_LIMIT) {
  /** @type {Map<string, string>} */
  const done = new Map();
  /** @type {Map<string, Promise<string|null>>} */
  const pending = new Map();

  function remember(key, value) {
    done.delete(key);
    done.set(key, value);
    while (done.size > limit) done.delete(done.keys().next().value);
  }

  return {
    /** Synchronous read; refreshes recency. */
    peek(key) {
      if (!done.has(key)) return null;
      const value = done.get(key);
      remember(key, value);
      return value;
    },
    /**
     * Cached value, or the result of `render()` (deduplicated while in flight).
     * Failures are not cached, so a later attempt can succeed.
     * @param {string} key
     * @param {() => Promise<string|null> | string | null} render
     */
    async get(key, render) {
      const hit = this.peek(key);
      if (hit) return hit;
      if (pending.has(key)) return pending.get(key);
      const job = Promise.resolve()
        .then(render)
        .then((value) => {
          if (value) remember(key, value);
          return value ?? null;
        })
        .finally(() => pending.delete(key));
      pending.set(key, job);
      return job;
    },
    get size() {
      return done.size;
    },
    clear() {
      done.clear();
      pending.clear();
    },
  };
}

/** Shared cache for every library tile. */
export const libraryThumbs = createThumbCache();

/** Inline SVG markup → data URL usable as an <img> src (no script runs in <img>). */
export function svgToDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Stable key fragment for a colour map. */
export function colorsKey(colors) {
  if (!colors || typeof colors !== 'object') return '';
  return ['primary', 'secondary', 'accent', 'ink'].map((slot) => colors[slot] ?? '').join(',');
}
