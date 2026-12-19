/*
 * The app's five IndexedDB databases (ARCHITECTURE §10.1), one per record type.
 */
import { createKvStore } from './kvStore.js';

export const DATABASE_NAMES = Object.freeze({
  projects: 'hues-projects',
  collections: 'hues-collections',
  assets: 'hues-assets',
  savedMotifs: 'hues-saved-motifs',
  thumbnails: 'hues-thumbnails',
});

export const databases = Object.freeze({
  projects: createKvStore(DATABASE_NAMES.projects),
  collections: createKvStore(DATABASE_NAMES.collections),
  assets: createKvStore(DATABASE_NAMES.assets),
  savedMotifs: createKvStore(DATABASE_NAMES.savedMotifs),
  thumbnails: createKvStore(DATABASE_NAMES.thumbnails),
});

/**
 * Synchronous best knowledge: false once any database has fallen back to
 * memory (or when IndexedDB does not exist at all). Work kept in memory is
 * lost on reload, so the UI warns when this is false.
 * @returns {boolean}
 */
export function isPersistent() {
  return Object.values(databases).every((db) => db.isPersistent());
}

/**
 * Open every database now and report whether all of them persist.
 * @returns {Promise<boolean>}
 */
export async function checkPersistence() {
  const results = await Promise.all(Object.values(databases).map((db) => db.ready()));
  return results.every(Boolean);
}

/**
 * Delete every locally stored design, collection, upload, saved motif and
 * thumbnail ("delete my data"). Irreversible: callers confirm first.
 */
export async function clearAllStorage() {
  await Promise.all(Object.values(databases).map((db) => db.clear()));
}
