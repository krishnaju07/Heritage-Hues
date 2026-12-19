import { useCallback, useEffect, useRef, useState } from 'react';
import { TITLE_SUFFIX } from '@/config/brand.js';
import { isPersistent, startAutosave, startThumbnails } from '@/services';
import { getLibraryAsset, useEditorStore, useLibraryStore, useProjectStore } from '@/stores';
import { isValidId, reportError } from '@/utils';

const NOT_FOUND_CODES = new Set(['project/not-found', 'storage/not-found']);

/**
 * Opens a saved design for the studio and keeps it saved: loads it through
 * the project store, starts autosave and thumbnail rendering while it is open,
 * flushes and closes on the way out, and keeps the page title in sync.
 *
 * @param {string|undefined} projectId  route param (untrusted)
 * @returns {{ state: 'loading'|'ready'|'not-found'|'error', retry: () => void, saveNow: () => Promise<void>, persistent: boolean }}
 */
export function useEditorSession(projectId) {
  const valid = isValidId(projectId);
  const status = useProjectStore((s) => s.status);
  const error = useProjectStore((s) => s.error);
  const loadedId = useProjectStore((s) => s.project?.id ?? null);
  const name = useProjectStore((s) => s.project?.name ?? '');
  const [attempt, setAttempt] = useState(0);
  const autosaveRef = useRef(null);
  const ready = valid && status === 'ready' && loadedId === projectId;

  // A different design: fresh selection, zoom and mode (panels and tabs are kept).
  useEffect(() => {
    if (valid) useEditorStore.getState().resetForProject();
  }, [projectId, valid]);

  useEffect(() => {
    if (!valid) return;
    Promise.resolve(useProjectStore.getState().load(projectId)).catch((cause) =>
      reportError(cause, 'editor: load project'),
    );
    const library = useLibraryStore.getState();
    if (library.status === 'idle') {
      Promise.resolve(library.load()).catch((cause) => reportError(cause, 'editor: load library'));
    }
  }, [projectId, valid, attempt]);

  useEffect(() => {
    if (!ready) return undefined;
    const autosave = startAutosave(useProjectStore);
    const thumbnails = startThumbnails(useProjectStore, { getAsset: getLibraryAsset });
    autosaveRef.current = autosave;
    return () => {
      autosaveRef.current = null;
      // stop() flushes the last edit before detaching; nothing is lost on navigation.
      autosave.stop().catch((cause) => reportError(cause, 'editor: final save'));
      thumbnails.stop().catch((cause) => reportError(cause, 'editor: final thumbnail'));
    };
  }, [ready]);

  // Leaving the studio closes the document (the autosave cleanup above has captured its last state).
  useEffect(() => () => useProjectStore.getState().close(), []);

  useEffect(() => {
    if (!ready) return undefined;
    const previous = document.title;
    document.title = `${name || 'Untitled design'} — ${TITLE_SUFFIX}`;
    return () => {
      document.title = previous;
    };
  }, [ready, name]);

  const saveNow = useCallback(async () => {
    const autosave = autosaveRef.current;
    if (!autosave) return;
    await autosave.flush();
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  let state = 'loading';
  if (!valid) state = 'not-found';
  else if (ready) state = 'ready';
  else if (status === 'error') state = NOT_FOUND_CODES.has(error?.code) ? 'not-found' : 'error';

  return { state, retry, saveNow, persistent: ready ? isPersistent() : true };
}
