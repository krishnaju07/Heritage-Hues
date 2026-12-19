/*
 * useProjectStore (ARCHITECTURE §11): the open project, its load / save
 * status and snapshot history. Edits go through apply(operation, ...args)
 * with a pure model operation; convenience wrappers live in projectActions.
 */
import { create } from 'zustand';
import { createProject, isDeepEqual, removeMissingAssets, validateProject } from '@/model';
import { projectRepo } from '@/services/storage';
import { AppError } from '@/utils';
import {
  beginGestureState,
  endGestureState,
  freshHistory,
  recordChange,
  redoState,
  undoState,
} from './history.js';
import { notifyProjectSaved } from './projectSaves.js';

const IDLE_SAVE = Object.freeze({ status: 'idle', savedAt: null, error: null });

/** `{ mergeKey }` as the last apply() argument (never a document patch: no document has that field). */
const isApplyOptions = (value) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.hasOwn(value, 'mergeKey') &&
  Object.keys(value).length === 1;

function initialState() {
  return {
    project: null,
    persisted: null,
    status: 'idle',
    error: null,
    save: IDLE_SAVE,
    ...freshHistory(),
  };
}

const asAppError = (error, code, message) =>
  error instanceof AppError ? error : new AppError(code, message, { cause: error });

let loadToken = 0;

/**
 * `(assetId) => boolean`: whether an upload still exists. Registered by the
 * library store, which owns the asset list; until then every upload counts as present.
 */
let assetExists = null;

/** Register the upload check used when undo / redo restore a snapshot. */
export function setHistoryAssetCheck(check) {
  assetExists = typeof check === 'function' ? check : null;
}

// A snapshot taken before an upload was deleted must not bring that upload back.
const restore = (snapshot) => (assetExists ? removeMissingAssets(snapshot, assetExists) : snapshot);

export const useProjectStore = create((set, get) => ({
  ...initialState(),

  /**
   * Open a stored project. Resolves to the project, or null (status 'error')
   * when it is missing or unreadable. A newer load supersedes an older one.
   * @param {string} id
   */
  async load(id) {
    const current = get();
    if (current.status === 'ready' && current.project?.id === id) return current.project;
    const token = ++loadToken;
    set({ ...initialState(), status: 'loading' });
    try {
      const project = await projectRepo.get(id);
      if (token !== loadToken) return null;
      if (!project) {
        set({
          status: 'error',
          error: new AppError(
            'project/not-found',
            'This design could not be found. It may have been deleted.',
          ),
        });
        return null;
      }
      set({
        project,
        persisted: project,
        status: 'ready',
        save: { status: 'saved', savedAt: project.updatedAt, error: null },
      });
      return project;
    } catch (error) {
      if (token !== loadToken) return null;
      set({
        status: 'error',
        error: asAppError(error, 'project/load-failed', 'This design could not be opened.'),
      });
      return null;
    }
  },

  /**
   * Create, store and open a new project.
   * @param {{ garmentId: string, name?: string, collectionId?: string|null }} options
   * @returns {Promise<string>} the new project id
   * @throws {AppError} project/unknown-garment, storage/…
   */
  async create(options) {
    const project = await projectRepo.save(createProject(options), { touch: false });
    loadToken += 1;
    set({
      ...initialState(),
      project,
      persisted: project,
      status: 'ready',
      save: { status: 'saved', savedAt: project.updatedAt, error: null },
    });
    notifyProjectSaved(project);
    return project.id;
  },

  /**
   * Open a document directly (import, remix in place). Validated; history is
   * cleared; autosave stores it.
   * @returns {object} the validated project
   * @throws {AppError} project/invalid
   */
  replace(input) {
    const { ok, project } = validateProject(input);
    if (!ok) throw new AppError('project/invalid', 'This design file could not be opened.');
    loadToken += 1;
    const persisted = get().persisted?.id === project.id ? get().persisted : null;
    set({ ...initialState(), project, persisted, status: 'ready' });
    return project;
  },

  /** Close the open project (autosave flushes pending work first). */
  close() {
    loadToken += 1;
    set(initialState());
  },

  /**
   * Run a pure model operation on the open project and record history.
   * Usage: apply(updateRegion, 'collar', { color }, { mergeKey: 'collar.color' }).
   * @param {(project: object, ...args: unknown[]) => object} operation
   * @returns {boolean} true when the document changed
   */
  apply(operation, ...args) {
    if (typeof operation !== 'function') throw new TypeError('apply() needs a model operation');
    const options = args.length && isApplyOptions(args[args.length - 1]) ? args.pop() : {};
    const state = get();
    if (!state.project) return false;
    const next = operation(state.project, ...args);
    if (next === state.project) return false;
    if (!next || typeof next !== 'object' || next.id !== state.project.id) {
      throw new TypeError(`${operation.name || 'operation'} did not return a project`);
    }
    set(recordChange(state, next, { mergeKey: options.mergeKey, now: Date.now() }));
    return true;
  },

  /** @returns {boolean} true when a step was undone (deleted uploads stay deleted) */
  undo() {
    const next = undoState(get(), { restore });
    if (next) set(next);
    return Boolean(next);
  },

  /** @returns {boolean} true when a step was redone (deleted uploads stay deleted) */
  redo() {
    const next = redoState(get(), { restore });
    if (next) set(next);
    return Boolean(next);
  },

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,

  /** Start a continuous interaction (slider or motif drag): it becomes one undo step. */
  beginGesture() {
    set({ gesture: beginGestureState(get().gesture) });
  },

  /**
   * End the interaction started by beginGesture. The merge chain is kept: the
   * next change with the same mergeKey inside MERGE_WINDOW_MS joins this step.
   */
  endGesture() {
    set({ gesture: endGestureState(get().gesture) });
  },

  /** Merge a save-status patch ({ status, savedAt, error }); used by autosave. */
  reportSave(patch) {
    const save = { ...get().save, ...patch };
    if (!isDeepEqual(save, get().save)) set({ save });
  },

  /**
   * Record that `project` is the stored version (ignored if another project is
   * open) and announce the save. `stored` is the record as written (with its
   * new updatedAt); it defaults to `project`.
   */
  markPersisted(project, stored = project) {
    if (!project) return;
    if (get().project?.id === project.id) set({ persisted: project });
    notifyProjectSaved(stored);
  },

  /**
   * Save the open project now (⌘S), outside the autosave debounce.
   * @returns {Promise<object|null>} the stored project
   */
  async saveNow() {
    const { project, persisted } = get();
    if (!project || project === persisted) return project;
    get().reportSave({ status: 'saving' });
    try {
      const stored = await projectRepo.save(project);
      get().markPersisted(project, stored);
      if (get().project === project)
        get().reportSave({ status: 'saved', savedAt: stored.updatedAt, error: null });
      return stored;
    } catch (error) {
      const shown = asAppError(
        error,
        'storage/write-failed',
        'Your latest changes could not be saved.',
      );
      get().reportSave({ status: 'error', error: shown });
      throw shown;
    }
  },
}));
