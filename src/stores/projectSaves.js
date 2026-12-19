/*
 * Project save notifications. Every version the project store writes
 * (autosave, ⌘S, create) is announced here with the record as stored, so
 * lists outside the studio (the collection store's metas) reflect renames and
 * new projects without a reload. Listeners never break a save: a throwing
 * listener is reported and the others still run.
 */
import { reportError } from '@/utils';

const listeners = new Set();

/**
 * @param {(stored: object) => void} listener receives the stored Project
 * @returns {() => void} unsubscribe
 */
export function onProjectSaved(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Announce a stored project version. */
export function notifyProjectSaved(stored) {
  if (!stored || typeof stored !== 'object') return;
  for (const listener of [...listeners]) {
    try {
      listener(stored);
    } catch (error) {
      reportError(error, 'project saved listener');
    }
  }
}
