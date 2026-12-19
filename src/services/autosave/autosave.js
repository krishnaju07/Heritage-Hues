/*
 * Autosave (ARCHITECTURE §10.3). Subscribes to the project store, saves 800 ms
 * after the last change, flushes when the page is hidden or closed, retries a
 * failed write once, and reports { status, savedAt, error } back to the store.
 * Pending changes are kept per project id, so switching projects while a save
 * is in flight never drops the previous project's last edit.
 *
 * Store contract (provided by useProjectStore):
 *   state.project    current Project | null
 *   state.persisted  the Project reference known to be in storage
 *   state.save       { status, savedAt, error }
 *   state.reportSave(patch)        merges into state.save
 *   state.markPersisted(project, stored)  records a stored reference (ignored for other
 *                                  projects) and announces `stored`, the record as written
 */
import { AppError, reportError } from '@/utils';
import { projectRepo } from '../storage/index.js';

export const AUTOSAVE_DELAY_MS = 800;
export const AUTOSAVE_RETRY_MS = 1000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {{ getState: Function, subscribe: Function }} store zustand store (useProjectStore)
 * @param {{ repo?: { save: Function }, delay?: number, retryDelay?: number, target?: EventTarget|null, doc?: Document|null }} [options]
 * @returns {{ flush: () => Promise<void>, stop: () => Promise<void>, pending: () => boolean }}
 */
export function startAutosave(store, options = {}) {
  const {
    repo = projectRepo,
    delay = AUTOSAVE_DELAY_MS,
    retryDelay = AUTOSAVE_RETRY_MS,
    target = typeof window === 'undefined' ? null : window,
    doc = typeof document === 'undefined' ? null : document,
  } = options;
  const pending = new Map();
  let timer = null;
  let inFlight = null;
  let stopped = false;

  const isCurrent = (project) => store.getState().project?.id === project.id;
  const report = (project, save) => {
    if (isCurrent(project)) store.getState().reportSave(save);
  };

  const clearTimer = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  async function saveWithRetry(project) {
    try {
      return await repo.save(project);
    } catch (error) {
      reportError(error, 'autosave: first attempt failed, retrying');
      await wait(retryDelay);
      return repo.save(project);
    }
  }

  async function drain() {
    while (pending.size) {
      const [id, project] = pending.entries().next().value;
      pending.delete(id);
      report(project, { status: 'saving' });
      try {
        const saved = await saveWithRetry(project);
        store.getState().markPersisted(project, saved);
        if (!pending.has(id))
          report(project, { status: 'saved', savedAt: saved.updatedAt, error: null });
      } catch (error) {
        reportError(error, 'autosave');
        const shown =
          error instanceof AppError
            ? error
            : new AppError('storage/write-failed', 'Your latest changes could not be saved.', {
                cause: error,
              });
        report(project, { status: 'error', error: shown });
      }
    }
  }

  /** Save every pending change now (waits for a save already in flight first). */
  function flush() {
    clearTimer();
    if (inFlight) return inFlight.then(flush);
    if (!pending.size) return Promise.resolve();
    inFlight = drain().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  function schedule(project) {
    pending.set(project.id, project);
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      flush();
    }, delay);
    if (store.getState().save?.status !== 'idle') report(project, { status: 'idle' });
  }

  const unsubscribe = store.subscribe((state, previous) => {
    if (stopped || state.project === previous.project) return;
    const left = previous.project && (!state.project || state.project.id !== previous.project.id);
    if (left && pending.has(previous.project.id)) flush();
    const project = state.project;
    if (!project) return;
    if (project === state.persisted) {
      // Back on the stored version (e.g. undo to the last save): nothing to write.
      if (pending.delete(project.id) && state.save?.savedAt)
        store.getState().reportSave({ status: 'saved' });
      return;
    }
    schedule(project);
  });

  const onVisibility = () => {
    if (doc.visibilityState === 'hidden') flush();
  };
  target?.addEventListener('pagehide', flush);
  doc?.addEventListener('visibilitychange', onVisibility);

  return {
    flush,
    /** True while a change is waiting for, or in, a save. */
    pending: () => pending.size > 0 || inFlight !== null,
    /** Stop listening; pending changes are saved first. */
    stop() {
      stopped = true;
      unsubscribe();
      target?.removeEventListener('pagehide', flush);
      doc?.removeEventListener('visibilitychange', onVisibility);
      return flush();
    },
  };
}
