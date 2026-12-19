/*
 * useCollectionStore (ARCHITECTURE §11): the user's collections and the
 * metas of every saved project ("looks"). When a look is also open in the
 * studio, edits go through useProjectStore so history and autosave stay
 * consistent with what the editor shows. Every project save (autosave, ⌘S,
 * a new design) is folded into the loaded lists, so they never need a reload.
 */
import { create } from 'zustand';
import { CAPS } from '@/constants';
import {
  createCollection as createCollectionDocument,
  createProject,
  createProjectFromSampleLook,
  isDeepEqual,
  renameProject,
  setProjectCollection,
  toProjectMeta,
  updateLook,
  validateCollection,
  validateProjectMeta,
} from '@/model';
import { byUpdatedDesc, collectionRepo, projectRepo } from '@/services/storage';
import { AppError, reportError } from '@/utils';
import { reconcileCollections, reorderIds } from './collectionMembership.js';
import { onProjectSaved } from './projectSaves.js';
import { useProjectStore } from './projectStore.js';

const COLLECTION_FIELDS = ['name', 'description', 'season', 'coverProjectId'];

const notFound = () => new AppError('collection/not-found', 'That collection no longer exists.');
const lookMissing = () => new AppError('collection/look-missing', 'That design no longer exists.');
const full = () =>
  new AppError('collection/full', `A collection holds at most ${CAPS.collectionLooks} looks.`);

/**
 * Apply a model operation to a stored project. If the project is open in the
 * studio the change goes through the project store (one undo step) and is saved now.
 * @returns {Promise<object>} the stored project
 */
async function editProject(id, operation, ...args) {
  const studio = useProjectStore.getState();
  if (studio.project?.id === id) {
    studio.apply(operation, ...args);
    return (await useProjectStore.getState().saveNow()) ?? useProjectStore.getState().project;
  }
  const project = await projectRepo.get(id);
  if (!project) throw lookMissing();
  const next = operation(project, ...args);
  return next === project ? project : projectRepo.save(next);
}

/** Metas saved while a load was reading storage win over the (possibly older) listed ones. */
function withSaved(metas, saved) {
  if (!saved.size) return metas;
  const byId = new Map(metas.map((m) => [m.id, m]));
  for (const meta of saved.values()) {
    const listed = byId.get(meta.id);
    if (!listed || listed.updatedAt <= meta.updatedAt) byId.set(meta.id, meta);
  }
  return [...byId.values()].sort(byUpdatedDesc);
}

export const useCollectionStore = create((set, get) => {
  const findCollection = (id) => get().collections.find((c) => c.id === id) ?? null;
  const findMeta = (id) => get().projects.find((m) => m.id === id) ?? null;
  /** The running load(), shared by concurrent callers. */
  let loading = null;
  /** Metas stored while `loading` runs (its storage read may predate them). */
  let savedDuringLoad = new Map();
  /** Looks deleted in this session; a save landing after the delete must not list them again. */
  const removedIds = new Set();

  /** Store a collection and put it into state (newest-updated first). */
  async function storeCollection(collection) {
    const stored = await collectionRepo.save(collection);
    set({ collections: [stored, ...get().collections.filter((c) => c.id !== stored.id)] });
    return stored;
  }

  /** Put a meta into state (replacing an older one), newest first. */
  function putMeta(meta) {
    if (loading) savedDuringLoad.set(meta.id, meta);
    const current = findMeta(meta.id);
    if (current && isDeepEqual(current, meta)) return;
    set({
      projects: [meta, ...get().projects.filter((m) => m.id !== meta.id)].sort(byUpdatedDesc),
    });
  }

  /** Put a project's meta into state (replacing an older one), newest first. */
  function upsertMeta(project) {
    const meta = toProjectMeta(project);
    putMeta(meta);
    return meta;
  }

  /**
   * A project was stored outside this store (autosave, ⌘S, the studio's create):
   * refresh its meta and file it in its collection's order. Before the first
   * load there are no lists to refresh; during a load the meta is kept for it.
   */
  function syncSaved(stored) {
    const meta = validateProjectMeta(stored);
    if (!meta || removedIds.has(meta.id)) return;
    if (loading) savedDuringLoad.set(meta.id, meta);
    if (get().status !== 'ready') return;
    const current = findMeta(meta.id);
    if (current && (current.updatedAt > meta.updatedAt || isDeepEqual(current, meta))) return;
    putMeta(meta);
    const { collections, changed } = reconcileCollections(get().collections, get().projects);
    if (!changed.length) return;
    set({ collections });
    Promise.all(changed.map((c) => collectionRepo.save(c))).catch((error) => {
      // The repaired order is already shown; it is written again on the next change.
      reportError(error, 'collections: membership repair not saved');
    });
  }

  onProjectSaved(syncSaved);

  async function withoutLook(collectionId, projectId) {
    const collection = findCollection(collectionId);
    if (!collection || !collection.projectIds.includes(projectId)) return;
    await storeCollection({
      ...collection,
      projectIds: collection.projectIds.filter((id) => id !== projectId),
      coverProjectId: collection.coverProjectId === projectId ? null : collection.coverProjectId,
    });
  }

  async function withLook(collectionId, projectId, afterId) {
    const collection = findCollection(collectionId);
    if (!collection || collection.projectIds.includes(projectId)) return;
    const ids = collection.projectIds.slice();
    const at = afterId ? ids.indexOf(afterId) : -1;
    ids.splice(at === -1 ? ids.length : at + 1, 0, projectId);
    await storeCollection({ ...collection, projectIds: ids });
  }

  const assertRoom = (collectionId) => {
    const collection = findCollection(collectionId);
    if (collection && collection.projectIds.length >= CAPS.collectionLooks) throw full();
  };

  return {
    collections: [],
    projects: [],
    status: 'idle',
    error: null,

    /**
     * Read collections and project metas, reconciling membership (repairs are
     * saved back). Concurrent calls share one read.
     * @returns {Promise<void>}
     */
    load() {
      if (loading) return loading;
      savedDuringLoad = new Map();
      set({ status: 'loading', error: null });
      loading = (async () => {
        try {
          const [stored, listed] = await Promise.all([collectionRepo.list(), projectRepo.list()]);
          const projects = withSaved(listed, savedDuringLoad).filter((m) => !removedIds.has(m.id));
          const { collections, changed } = reconcileCollections(stored, projects);
          set({ collections, projects, status: 'ready' });
          await Promise.all(changed.map((c) => collectionRepo.save(c))).catch((error) => {
            // The repaired order is already shown; it is written again on the next change.
            reportError(error, 'collections: membership repair not saved');
          });
        } catch (error) {
          const shown =
            error instanceof AppError
              ? error
              : new AppError('collection/load-failed', 'Your collections could not be loaded.', {
                  cause: error,
                });
          set({ status: 'error', error: shown });
        }
      })().finally(() => {
        loading = null;
        savedDuringLoad = new Map();
      });
      return loading;
    },

    /** @returns {Promise<object>} the new Collection */
    async createCollection(partial = {}) {
      const { name, description, season } = partial ?? {};
      return storeCollection(createCollectionDocument({ name, description, season }));
    },

    /** Patch name, description, season or coverProjectId. @returns {Promise<object>} */
    async updateCollection(id, patch = {}) {
      const collection = findCollection(id);
      if (!collection) throw notFound();
      const fields = Object.fromEntries(
        COLLECTION_FIELDS.filter((k) => Object.hasOwn(patch ?? {}, k)).map((k) => [k, patch[k]]),
      );
      const { ok, collection: next } = validateCollection({ ...collection, ...fields });
      if (!ok) throw notFound();
      return storeCollection(next);
    },

    /** Delete a collection; its looks move to "Unfiled". */
    async removeCollection(id) {
      const collection = findCollection(id);
      if (!collection) return;
      const members = get().projects.filter((m) => m.collectionId === id);
      for (const meta of members)
        upsertMeta(await editProject(meta.id, setProjectCollection, null));
      await collectionRepo.remove(id);
      set({ collections: get().collections.filter((c) => c.id !== id) });
    },

    /**
     * New look in a collection (or unfiled with null).
     * @returns {Promise<string>} project id
     */
    async createLook(collectionId, { garmentId, name } = {}) {
      if (collectionId !== null && !findCollection(collectionId)) throw notFound();
      assertRoom(collectionId);
      const project = await projectRepo.save(createProject({ garmentId, name, collectionId }), {
        touch: false,
      });
      upsertMeta(project);
      if (collectionId) await withLook(collectionId, project.id);
      return project.id;
    },

    /** Copy a look next to the original. @returns {Promise<string>} new project id */
    async duplicateLook(id) {
      const meta = findMeta(id);
      if (!meta) throw lookMissing();
      const inCollection =
        meta.collectionId && findCollection(meta.collectionId) ? meta.collectionId : null;
      if (inCollection) assertRoom(inCollection);
      if (useProjectStore.getState().project?.id === id) await useProjectStore.getState().saveNow();
      const copy = await projectRepo.duplicate(id, { collectionId: inCollection });
      upsertMeta(copy);
      if (inCollection) await withLook(inCollection, copy.id, id);
      return copy.id;
    },

    async renameLook(id, name) {
      if (!findMeta(id)) throw lookMissing();
      upsertMeta(await editProject(id, renameProject, name));
    },

    /**
     * Patch a look's details (description, fabric, details, season, notes),
     * sanitised and clamped by the model's updateLook, then saved. An open
     * design changes through the studio (one undo step, saved now).
     * @param {string} projectId
     * @param {object} patch partial LookMeta
     * @returns {Promise<object>} the stored Project
     * @throws {AppError} collection/look-missing, storage/…
     */
    async updateLookMeta(projectId, patch) {
      const stored = await editProject(projectId, updateLook, patch);
      if (!removedIds.has(stored.id)) upsertMeta(stored);
      return stored;
    },

    /** Move a look to another collection, or to "Unfiled" with null. */
    async moveLook(id, collectionId) {
      const meta = findMeta(id);
      if (!meta) throw lookMissing();
      if (collectionId !== null && !findCollection(collectionId)) throw notFound();
      if (meta.collectionId === collectionId) return;
      assertRoom(collectionId);
      upsertMeta(await editProject(id, setProjectCollection, collectionId));
      await withoutLook(meta.collectionId, id);
      if (collectionId) await withLook(collectionId, id);
    },

    /** Reorder a collection's looks; ids left out keep their relative order at the end. */
    async reorderLooks(collectionId, ids) {
      const collection = findCollection(collectionId);
      if (!collection) throw notFound();
      const projectIds = reorderIds(collection.projectIds, ids);
      if (projectIds.every((id, i) => id === collection.projectIds[i])) return;
      await storeCollection({ ...collection, projectIds });
    },

    /** Delete a look (and its thumbnail); closes it in the studio if open. */
    async removeLook(id) {
      const meta = findMeta(id);
      if (useProjectStore.getState().project?.id === id) useProjectStore.getState().close();
      await projectRepo.remove(id);
      removedIds.add(id);
      set({ projects: get().projects.filter((m) => m.id !== id) });
      if (meta?.collectionId) await withoutLook(meta.collectionId, id);
    },

    /**
     * Create (unfiled) and store a project that remixes a lookbook look.
     * @param {object} sampleLook SampleLook from '@/assets/lookbook'
     * @returns {Promise<string>} project id
     */
    async remixSampleLook(sampleLook) {
      const project = await projectRepo.save(createProjectFromSampleLook(sampleLook), {
        touch: false,
      });
      upsertMeta(project);
      return project.id;
    },
  };
});
