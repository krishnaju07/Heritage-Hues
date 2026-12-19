/*
 * Collection, asset (uploads) and saved-motif repositories. Reads are
 * validated (unreadable records are skipped and reported); writes are
 * validated first and rejected with an AppError when invalid.
 */
import { AppError, isValidId, reportError } from '@/utils';
import { validateAsset, validateCollection, validateSavedMotif } from '@/model';
import { sanitizeSvg } from '../uploads/svgSanitizer.js';
import { databases } from './databases.js';

const hasPrefix = (id, prefix) => isValidId(id) && id.startsWith(`${prefix}_`);
const byDateDesc = (field) => (a, b) => (a[field] === b[field] ? 0 : a[field] < b[field] ? 1 : -1);

/** Generic validated repository over one kv store. */
function createRepo(kv, { prefix, validate, sortField, label, invalidMessage }) {
  const read = (key, value) => {
    const record = validate(value);
    if (record && record.id === key) return record;
    reportError(
      new Error(`unreadable ${label} record ${String(key).slice(0, 40)}`),
      `${label}Repo`,
    );
    return null;
  };
  return {
    /** Every readable record, newest first. */
    async list() {
      const records = [];
      for (const [key, value] of await kv.entries()) {
        const record = read(key, value);
        if (record) records.push(record);
      }
      return records.sort(byDateDesc(sortField));
    },
    /** @returns {Promise<object|null>} */
    async get(id) {
      if (!hasPrefix(id, prefix)) return null;
      const value = await kv.get(id);
      return value === undefined ? null : read(id, value);
    },
    /**
     * @returns {Promise<object>} the stored record
     * @throws {AppError} storage/invalid-<label>
     */
    async save(record, { touch = false } = {}) {
      const valid = validate(record);
      if (!valid) throw new AppError(`storage/invalid-${label}`, invalidMessage);
      const stored = touch ? { ...valid, updatedAt: new Date().toISOString() } : valid;
      await kv.set(stored.id, stored);
      return stored;
    },
    async remove(id) {
      if (hasPrefix(id, prefix)) await kv.delete(id);
    },
  };
}

/** Collections: list newest-updated first; save stamps updatedAt. */
export function createCollectionRepo(kv) {
  const repo = createRepo(kv, {
    prefix: 'col',
    label: 'collection',
    sortField: 'updatedAt',
    validate: (value) => validateCollection(value).collection,
    invalidMessage: 'This collection could not be saved.',
  });
  return { ...repo, save: (collection) => repo.save(collection, { touch: true }) };
}

/** Uploaded assets: vector markup is re-sanitised on every read and write. */
export function createAssetRepo(kv) {
  return createRepo(kv, {
    prefix: 'ast',
    label: 'asset',
    sortField: 'createdAt',
    validate: (value) => validateAsset(value, { sanitizeSvg }).asset,
    invalidMessage: 'This upload could not be stored.',
  });
}

/** Saved motifs (personal library). */
export function createSavedMotifRepo(kv) {
  const repo = createRepo(kv, {
    prefix: 'sav',
    label: 'saved-motif',
    sortField: 'createdAt',
    validate: (value) => validateSavedMotif(value).savedMotif,
    invalidMessage: 'This motif could not be saved to your library.',
  });
  return { list: repo.list, save: repo.save, remove: repo.remove, get: repo.get };
}

export const collectionRepo = createCollectionRepo(databases.collections);
export const assetRepo = createAssetRepo(databases.assets);
export const savedMotifRepo = createSavedMotifRepo(databases.savedMotifs);
