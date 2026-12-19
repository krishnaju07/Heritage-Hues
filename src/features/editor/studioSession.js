import { startAutosave, startThumbnails } from '@/services';
import { getLibraryAsset, useProjectStore } from '@/stores';
import { reportError } from '@/utils';

/*
 * One studio session for the whole app. Two EditorPage instances can be alive
 * at once: the room transition keeps the page you are leaving mounted while the
 * next one enters, and StrictMode mounts every effect twice in development.
 * This module makes sure that
 *  - autosave and thumbnails run exactly once while any studio page is open:
 *    reference-counted, and the last release stops them one tick later, so an
 *    immediate re-acquire (StrictMode's remount) keeps the running instance;
 *  - only the page that opened the current design closes it on the way out,
 *    so a page fading out never closes the design the next page just opened.
 */

/**
 * @typedef {object} SavingHandle
 * @property {() => Promise<void>} flush   save pending changes now
 * @property {() => Promise<void>} stop    detach; pending changes are saved first
 */

/**
 * @param {object} options
 * @param {() => SavingHandle} options.startSaving
 * @param {(run: () => void) => void} [options.defer]   when the last release stops saving
 * @param {(error: unknown) => void} [options.onStopError]
 */
export function createStudioSession({
  startSaving,
  defer = (run) => queueMicrotask(run),
  onStopError = () => {},
}) {
  /** @type {SavingHandle|null} */
  let saving = null;
  let users = 0;
  let stopQueued = false;
  /** @type {object|null} */
  let owner = null;

  function stopIfUnused() {
    stopQueued = false;
    if (users > 0 || !saving) return;
    const handle = saving;
    saving = null;
    Promise.resolve()
      .then(() => handle.stop())
      .catch(onStopError);
  }

  return {
    /**
     * Keep autosave and thumbnails running. Returns the release function
     * (idempotent), shaped to be returned from an effect.
     * @returns {() => void}
     */
    retainSaving() {
      users += 1;
      if (!saving) saving = startSaving();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        users -= 1;
        if (users > 0 || stopQueued) return;
        stopQueued = true;
        defer(stopIfUnused);
      };
    },

    /** Save pending changes now (resolves at once when saving is not running). */
    flush() {
      return saving ? Promise.resolve(saving.flush()) : Promise.resolve();
    },

    /** True while autosave runs. */
    isSaving: () => saving !== null,

    /**
     * Mark the caller as the page that opened `projectId`; a later claim
     * (the next page) takes over.
     * @param {string} projectId
     * @returns {{ projectId: string }} the claim to pass to release()
     */
    claim(projectId) {
      owner = { projectId };
      return owner;
    },

    /**
     * Give up a claim. True when it was still the current one, i.e. the
     * caller should close its design; false when another page took over.
     * @param {{ projectId: string }} claim
     */
    release(claim) {
      if (owner !== claim) return false;
      owner = null;
      return true;
    },
  };
}

/** Autosave plus thumbnails on the project store; thumbnails stop after the final save. */
function startStudioSaving() {
  const autosave = startAutosave(useProjectStore);
  const thumbnails = startThumbnails(useProjectStore, { getAsset: getLibraryAsset });
  return {
    flush: () => autosave.flush(),
    async stop() {
      try {
        await autosave.stop();
      } finally {
        await thumbnails.stop();
      }
    },
  };
}

/** The app's studio session (see createStudioSession). */
export const studioSession = createStudioSession({
  startSaving: startStudioSaving,
  onStopError: (error) => reportError(error, 'editor: final save'),
});
