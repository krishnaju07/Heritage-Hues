/*
 * Key-value store over one IndexedDB database (idb-keyval createStore), with
 * a transparent in-memory fallback when IndexedDB is missing or refuses to
 * open (private browsing, blocked storage, jsdom). The backend is chosen once,
 * lazily, on first use. Later IndexedDB failures are reported to the caller
 * as AppErrors rather than silently switching to memory (that would lose work).
 */
import { clear, createStore, del, entries, get, set } from 'idb-keyval';
import { AppError, reportError } from '@/utils';

const OBJECT_STORE = 'records';
const PROBE_KEY = '__hues_probe__';

const hasIndexedDb = () => typeof indexedDB !== 'undefined' && indexedDB !== null;

function writeError(error) {
  if (error?.name === 'QuotaExceededError') {
    return new AppError(
      'storage/full',
      'Your browser storage is full. Delete some designs or uploads and try again.',
      {
        cause: error,
      },
    );
  }
  return new AppError('storage/write-failed', 'Your work could not be saved. Please try again.', {
    cause: error,
  });
}

const readError = (error) =>
  new AppError(
    'storage/read-failed',
    'Your saved work could not be read. Please reload the page.',
    { cause: error },
  );

/**
 * @param {string} dbName IndexedDB database name, e.g. 'hues-projects'
 * @param {{ indexedDbAvailable?: () => boolean }} [options] seam for tests
 */
export function createKvStore(dbName, { indexedDbAvailable = hasIndexedDb } = {}) {
  let backend = null; // 'idb' | 'memory'
  let idbStore = null;
  let ready = null;
  const memory = new Map();

  async function init() {
    if (!indexedDbAvailable()) {
      backend = 'memory';
      return;
    }
    try {
      idbStore = createStore(dbName, OBJECT_STORE);
      await get(PROBE_KEY, idbStore);
      backend = 'idb';
    } catch (error) {
      reportError(error, `storage: ${dbName} unavailable, keeping work in memory for this session`);
      idbStore = null;
      backend = 'memory';
    }
  }

  const ensure = () => (ready ??= init());

  const store = {
    name: dbName,

    /** True unless this store fell back to memory. Before first use: whether IndexedDB exists. */
    isPersistent() {
      return backend ? backend === 'idb' : indexedDbAvailable();
    },

    /** Resolve the backend now; returns isPersistent(). */
    async ready() {
      await ensure();
      return backend === 'idb';
    },

    async get(key) {
      await ensure();
      if (backend === 'memory')
        return memory.has(key) ? structuredClone(memory.get(key)) : undefined;
      try {
        return await get(key, idbStore);
      } catch (error) {
        throw readError(error);
      }
    },

    async set(key, value) {
      await ensure();
      if (backend === 'memory') {
        try {
          memory.set(key, structuredClone(value));
        } catch (error) {
          throw writeError(error);
        }
        return;
      }
      try {
        await set(key, value, idbStore);
      } catch (error) {
        throw writeError(error);
      }
    },

    async delete(key) {
      await ensure();
      if (backend === 'memory') {
        memory.delete(key);
        return;
      }
      try {
        await del(key, idbStore);
      } catch (error) {
        throw writeError(error);
      }
    },

    /** All [key, value] pairs (probe key excluded). */
    async entries() {
      await ensure();
      if (backend === 'memory')
        return [...memory.entries()].map(([k, v]) => [k, structuredClone(v)]);
      try {
        return (await entries(idbStore)).filter(([key]) => key !== PROBE_KEY);
      } catch (error) {
        throw readError(error);
      }
    },

    async clear() {
      await ensure();
      if (backend === 'memory') {
        memory.clear();
        return;
      }
      try {
        await clear(idbStore);
      } catch (error) {
        throw writeError(error);
      }
    },
  };
  return store;
}
