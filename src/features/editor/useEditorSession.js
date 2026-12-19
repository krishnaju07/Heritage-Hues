import { useCallback, useEffect, useState } from 'react';
import { TITLE_SUFFIX } from '@/config/brand.js';
import { isPersistent } from '@/services';
import { useEditorStore, useLibraryStore, useProjectStore } from '@/stores';
import { isValidId, reportError } from '@/utils';
import { studioSession } from './studioSession.js';

const NOT_FOUND_CODES = new Set(['project/not-found', 'storage/not-found']);

/**
 * Opens a saved design for the studio and keeps it saved: loads it through
 * the project store, keeps autosave and thumbnails running while the studio
 * is open, closes the design (fresh editor state too) when the page leaves it
 * or switches to another one, and keeps the page title in sync.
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
  const ready = valid && status === 'ready' && loadedId === projectId;

  // One autosave + thumbnails for the app, however many studio pages are mounted.
  useEffect(() => studioSession.retainSaving(), []);

  useEffect(() => {
    if (!valid) return undefined;
    const claim = studioSession.claim(projectId);
    useEditorStore.getState().resetForProject();
    Promise.resolve(useProjectStore.getState().load(projectId)).catch((cause) =>
      reportError(cause, 'editor: load project'),
    );
    const library = useLibraryStore.getState();
    if (library.status === 'idle') {
      Promise.resolve(library.load()).catch((cause) => reportError(cause, 'editor: load library'));
    }
    return () => {
      // A page that another page has taken over from (room transition) leaves its design open.
      if (!studioSession.release(claim)) return;
      // Autosave already holds the last edit; closing makes it save straight away.
      useProjectStore.getState().close();
      useEditorStore.getState().resetForProject();
    };
  }, [projectId, valid, attempt]);

  useEffect(() => {
    if (!ready) return undefined;
    const previous = document.title;
    document.title = `${name || 'Untitled design'} — ${TITLE_SUFFIX}`;
    return () => {
      document.title = previous;
    };
  }, [ready, name]);

  // ⌘S: write what autosave is holding, then make sure the open design is stored.
  const saveNow = useCallback(async () => {
    await studioSession.flush();
    await useProjectStore.getState().saveNow();
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  let state = 'loading';
  if (!valid) state = 'not-found';
  else if (ready) state = 'ready';
  else if (status === 'error') state = NOT_FOUND_CODES.has(error?.code) ? 'not-found' : 'error';

  return { state, retry, saveNow, persistent: ready ? isPersistent() : true };
}
