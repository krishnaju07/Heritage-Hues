/*
 * useLibraryStore (ARCHITECTURE §11): the user's uploads (assets) and saved
 * motifs. Uploads go through services/uploads (validated, sanitised,
 * re-encoded) before they reach storage or the canvas. Deleting an upload
 * takes it off the open design, the stored designs and undo history.
 */
import { create } from 'zustand';
import { createSavedMotif, NAME_LENGTH, removeAssetUsage } from '@/model';
import { assetRepo, savedMotifRepo } from '@/services/storage';
import { processUpload } from '@/services/uploads';
import { AppError, sanitizeText } from '@/utils';
import { removeAssetFromStoredProjects } from './assetCleanup.js';
import { setHistoryAssetCheck, useProjectStore } from './projectStore.js';

/** Files accepted in one upload batch. */
export const MAX_FILES_PER_UPLOAD = 20;

const IDLE_UPLOAD = Object.freeze({ active: false, done: 0, total: 0 });
const byIdCache = new WeakMap();
/** Uploads deleted in this session (known gone even before the library has loaded). */
const removedAssetIds = new Set();

/** Id → asset map for the current assets array (cached per array reference). */
function indexAssets(assets) {
  let index = byIdCache.get(assets);
  if (!index) {
    index = new Map(assets.map((a) => [a.id, a]));
    byIdCache.set(assets, index);
  }
  return index;
}

const asAppError = (error, code, message) =>
  error instanceof AppError ? error : new AppError(code, message, { cause: error });

export const useLibraryStore = create((set, get) => ({
  assets: [],
  savedMotifs: [],
  status: 'idle',
  error: null,
  /** Progress of the running upload batch. */
  uploading: IDLE_UPLOAD,
  uploadErrors: [],

  /** Read uploads and saved motifs from storage. */
  async load() {
    set({ status: 'loading', error: null });
    try {
      const [assets, savedMotifs] = await Promise.all([assetRepo.list(), savedMotifRepo.list()]);
      set({ assets, savedMotifs, status: 'ready' });
    } catch (error) {
      set({
        status: 'error',
        error: asAppError(error, 'library/load-failed', 'Your uploads could not be loaded.'),
      });
    }
  },

  /**
   * Validate, store and add files. Files are processed one by one; each failure
   * is passed to `onError(error, file)` and listed in `uploadErrors`.
   * @param {FileList|File[]} files
   * @param {{ onError?: (error: AppError, file: File) => void }} [options]
   * @returns {Promise<object[]>} the added assets
   * @throws {AppError} when no file could be added (the first file's error), or too many files
   */
  async upload(files, { onError } = {}) {
    const list = Array.from(files ?? []);
    if (list.length > MAX_FILES_PER_UPLOAD) {
      throw new AppError(
        'upload/too-many-files',
        `Upload at most ${MAX_FILES_PER_UPLOAD} files at a time.`,
      );
    }
    const added = [];
    const errors = [];
    set({ uploading: { active: true, done: 0, total: list.length }, uploadErrors: [] });
    for (const file of list) {
      try {
        const stored = await assetRepo.save(await processUpload(file));
        added.push(stored);
        set({ assets: [stored, ...get().assets] });
      } catch (error) {
        const shown = asAppError(error, 'upload/failed', 'This file could not be uploaded.');
        errors.push({ fileName: sanitizeText(file?.name ?? '', NAME_LENGTH), error: shown });
        onError?.(shown, file);
      }
      set({ uploading: { ...get().uploading, done: get().uploading.done + 1 } });
    }
    set({ uploading: IDLE_UPLOAD, uploadErrors: errors });
    if (!added.length && errors.length) throw errors[0].error;
    return added;
  },

  /**
   * Remove an upload and everything that uses it: saved motifs made from it,
   * its print layers, border layers and placed motifs in the open design (one
   * undo step; undo never brings the upload back) and in every stored design.
   * @returns {Promise<void>}
   * @throws {AppError} storage/… when the upload itself could not be deleted
   */
  async removeAsset(id) {
    await assetRepo.remove(id);
    removedAssetIds.add(id);
    set({ assets: get().assets.filter((a) => a.id !== id) });
    const openId = useProjectStore.getState().project?.id ?? null;
    useProjectStore.getState().apply(removeAssetUsage, id);
    const dependent = get().savedMotifs.filter(
      (m) => m.source.kind === 'asset' && m.source.assetId === id,
    );
    await Promise.all(dependent.map((m) => savedMotifRepo.remove(m.id)));
    set({ savedMotifs: get().savedMotifs.filter((m) => !dependent.includes(m)) });
    await removeAssetFromStoredProjects(id, { skipId: openId });
  },

  /**
   * Rename an upload (sanitised; empty names are ignored).
   * @returns {Promise<object>} the stored asset
   * @throws {AppError} library/not-found
   */
  async renameAsset(id, name) {
    const asset = indexAssets(get().assets).get(id);
    if (!asset) throw new AppError('library/not-found', 'That upload no longer exists.');
    const clean = sanitizeText(name, NAME_LENGTH);
    if (!clean || clean === asset.name) return asset;
    const stored = await assetRepo.save({ ...asset, name: clean });
    set({ assets: get().assets.map((a) => (a.id === id ? stored : a)) });
    return stored;
  },

  /**
   * Save a motif (library motif or upload, with its recolour) to the personal library.
   * @param {{ name?: string, source: object, colors?: object }} entry
   * @returns {Promise<object>} SavedMotif
   * @throws {AppError} library/invalid-motif
   */
  async saveMotif(entry) {
    const saved = createSavedMotif(entry);
    if (saved.source.kind === 'asset' && !indexAssets(get().assets).has(saved.source.assetId)) {
      throw new AppError('library/invalid-motif', 'This upload is no longer in your library.');
    }
    const stored = await savedMotifRepo.save(saved);
    set({ savedMotifs: [stored, ...get().savedMotifs] });
    return stored;
  },

  async removeSavedMotif(id) {
    await savedMotifRepo.remove(id);
    set({ savedMotifs: get().savedMotifs.filter((m) => m.id !== id) });
  },
}));

/**
 * Synchronous asset lookup for engine resolvers (createResolvers({ getAsset })).
 * @param {string} id
 * @returns {object|null} Asset
 */
export function getLibraryAsset(id) {
  return indexAssets(useLibraryStore.getState().assets).get(id) ?? null;
}

/**
 * Whether an upload still exists: false once deleted, or when the loaded
 * library lacks it. Before the library has loaded, unknown uploads count as present.
 */
function assetStillExists(id) {
  if (removedAssetIds.has(id)) return false;
  const { status, assets } = useLibraryStore.getState();
  return status !== 'ready' || indexAssets(assets).has(id);
}

setHistoryAssetCheck(assetStillExists);
