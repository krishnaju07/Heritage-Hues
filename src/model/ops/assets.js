/*
 * Upload clean-up. Deleting an upload must take every use of it off the
 * design: print layers, border layers and placed motifs whose source is that
 * asset. Pure and immutable; the same project is returned when nothing uses it.
 */
import { VIEWS } from '@/constants';

/** Keep `list` (same reference) unless some entry draws an upload that `isGone` rejects. */
function keepDrawable(list, isGone) {
  const next = list.filter(
    (item) => !(item.source?.kind === 'asset' && isGone(item.source.assetId)),
  );
  return next.length === list.length ? list : next;
}

/** Rebuild each record whose `listKey` list lost entries; same map when none did. */
function pruneRecords(records, listKey, isGone) {
  let next = records;
  for (const [id, record] of Object.entries(records)) {
    const kept = keepDrawable(record[listKey], isGone);
    if (kept === record[listKey]) continue;
    if (next === records) next = { ...records };
    next[id] = { ...record, [listKey]: kept };
  }
  return next;
}

function pruneAssets(project, isGone) {
  const regions = pruneRecords(project.regions, 'prints', isGone);
  const borders = pruneRecords(project.borders, 'layers', isGone);
  let motifs = project.motifs;
  for (const view of VIEWS) {
    const kept = keepDrawable(project.motifs[view], isGone);
    if (kept !== project.motifs[view]) motifs = { ...motifs, [view]: kept };
  }
  if (regions === project.regions && borders === project.borders && motifs === project.motifs)
    return project;
  return { ...project, regions, borders, motifs };
}

/**
 * Remove every use of one upload: print layers, border layers and placed motifs
 * (both views) whose source is `{ kind: 'asset', assetId }`.
 * @param {object} project
 * @param {string} assetId 'ast_…'
 * @returns {object} Project (the same reference when the upload is not used)
 */
export function removeAssetUsage(project, assetId) {
  if (typeof assetId !== 'string' || !assetId) return project;
  return pruneAssets(project, (id) => id === assetId);
}

/**
 * Remove every use of uploads that no longer exist, e.g. before rendering a
 * stored design or restoring a history snapshot.
 * @param {object} project
 * @param {(assetId: string) => boolean} hasAsset true when the upload still exists
 * @returns {object} Project (the same reference when every upload exists)
 */
export function removeMissingAssets(project, hasAsset) {
  if (typeof hasAsset !== 'function') return project;
  return pruneAssets(project, (id) => !hasAsset(id));
}
