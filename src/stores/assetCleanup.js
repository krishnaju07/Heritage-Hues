/*
 * Deleting an upload: take it off every stored design. The design open in the
 * studio is skipped; it changes through the project store (one undo step) and
 * autosave writes it, so this pass never races autosave with an older copy.
 */
import { removeAssetUsage } from '@/model';
import { projectRepo } from '@/services/storage';
import { reportError } from '@/utils';
import { notifyProjectSaved } from './projectSaves.js';

/**
 * Remove every use of `assetId` from the stored designs, one at a time.
 * A design that cannot be read or written is reported and left as it is (the
 * engine and thumbnails skip missing uploads); the others are still cleaned.
 * @param {string} assetId
 * @param {{ skipId?: string|null, repo?: typeof projectRepo }} [options]
 * @returns {Promise<string[]>} ids of the designs that changed
 */
export async function removeAssetFromStoredProjects(
  assetId,
  { skipId = null, repo = projectRepo } = {},
) {
  let metas;
  try {
    metas = await repo.list();
  } catch (error) {
    reportError(error, 'library: designs not cleaned after deleting an upload');
    return [];
  }
  const changed = [];
  for (const meta of metas) {
    if (meta.id === skipId) continue;
    try {
      const project = await repo.get(meta.id);
      const next = project ? removeAssetUsage(project, assetId) : project;
      if (!next || next === project) continue;
      notifyProjectSaved(await repo.save(next));
      changed.push(meta.id);
    } catch (error) {
      reportError(error, 'library: a design could not be cleaned after deleting an upload');
    }
  }
  return changed;
}
