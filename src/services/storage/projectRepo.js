/*
 * Project and thumbnail repositories. Every read is validated; corrupted
 * records are skipped by list() and reported by get(); every write is
 * validated first so storage never holds an invalid document.
 */
import { createId, AppError, isSafeImageDataUrl, isValidId, reportError } from '@/utils';
import { validateProject, validateProjectMeta } from '@/model';
import { databases } from './databases.js';

const isProjectId = (id) => isValidId(id) && id.startsWith('prj_');

/** Newest first; ties broken by name for a stable order. */
export const byUpdatedDesc = (a, b) =>
  a.updatedAt === b.updatedAt ? a.name.localeCompare(b.name) : a.updatedAt < b.updatedAt ? 1 : -1;

/**
 * Thumbnail repository: one safe image data URL per project id.
 * @param {ReturnType<import('./kvStore.js').createKvStore>} kv
 */
export function createThumbnailRepo(kv) {
  return {
    /** @returns {Promise<string|null>} data URL, or null when missing or unsafe */
    async get(projectId) {
      if (!isProjectId(projectId)) return null;
      const value = await kv.get(projectId);
      return isSafeImageDataUrl(value) ? value : null;
    },
    /** @throws {AppError} storage/invalid-thumbnail */
    async save(projectId, dataUrl) {
      if (!isProjectId(projectId) || !isSafeImageDataUrl(dataUrl)) {
        throw new AppError('storage/invalid-thumbnail', 'The preview image could not be saved.');
      }
      await kv.set(projectId, dataUrl);
    },
    async remove(projectId) {
      if (isProjectId(projectId)) await kv.delete(projectId);
    },
    /** Copy a thumbnail to another project (used by duplicate). */
    async copy(fromId, toId) {
      const dataUrl = await this.get(fromId);
      if (dataUrl) await this.save(toId, dataUrl);
    },
  };
}

/**
 * Project repository.
 * @param {ReturnType<import('./kvStore.js').createKvStore>} kv
 * @param {ReturnType<typeof createThumbnailRepo>} thumbnails
 */
export function createProjectRepo(kv, thumbnails) {
  const repo = {
    /**
     * Lightweight metas of every readable project, newest first.
     * @returns {Promise<Array<{ id, name, garmentId, collectionId, updatedAt, look: { season } }>>}
     */
    async list() {
      const metas = [];
      for (const [key, value] of await kv.entries()) {
        const meta = validateProjectMeta(value);
        if (meta && meta.id === key) metas.push(meta);
        else
          reportError(
            new Error(`unreadable project record ${String(key).slice(0, 40)}`),
            'projectRepo.list',
          );
      }
      return metas.sort(byUpdatedDesc);
    },

    /**
     * @param {string} id
     * @returns {Promise<object|null>} validated Project, or null when there is none
     * @throws {AppError} storage/corrupt when the record exists but cannot be repaired
     */
    async get(id) {
      if (!isProjectId(id)) return null;
      const raw = await kv.get(id);
      if (raw === undefined) return null;
      const { ok, project } = validateProject(raw);
      if (!ok)
        throw new AppError('storage/corrupt', 'This design is damaged and cannot be opened.');
      return project.id === id ? project : { ...project, id };
    },

    /**
     * Validate and store a project, stamping updatedAt (unless touch is false).
     * @returns {Promise<object>} the stored Project
     * @throws {AppError} storage/invalid-project, storage/write-failed, storage/full
     */
    async save(project, { touch = true } = {}) {
      const { ok, project: valid } = validateProject(project);
      if (!ok)
        throw new AppError(
          'storage/invalid-project',
          'This design could not be saved because it is incomplete.',
        );
      const stored = touch ? { ...valid, updatedAt: new Date().toISOString() } : valid;
      await kv.set(stored.id, stored);
      return stored;
    },

    /** Delete a project and its thumbnail. */
    async remove(id) {
      if (!isProjectId(id)) return;
      await kv.delete(id);
      await thumbnails.remove(id);
    },

    /**
     * Copy a project under a new id (name "… copy" unless overridden), with its thumbnail.
     * @param {string} id
     * @param {{ name?: string, collectionId?: string|null }} [overrides]
     * @returns {Promise<object>} the new Project
     * @throws {AppError} storage/not-found
     */
    async duplicate(id, overrides = {}) {
      const source = await repo.get(id);
      if (!source) throw new AppError('storage/not-found', 'That design no longer exists.');
      const now = new Date().toISOString();
      const copy = {
        ...source,
        id: createId('prj'),
        name:
          typeof overrides.name === 'string' && overrides.name.trim()
            ? overrides.name
            : `${source.name} copy`,
        collectionId: Object.hasOwn(overrides, 'collectionId')
          ? overrides.collectionId
          : source.collectionId,
        createdAt: now,
        updatedAt: now,
      };
      const saved = await repo.save(copy, { touch: false });
      await thumbnails.copy(id, saved.id);
      return saved;
    },
  };
  return repo;
}

export const thumbnailRepo = createThumbnailRepo(databases.thumbnails);
export const projectRepo = createProjectRepo(databases.projects, thumbnailRepo);
