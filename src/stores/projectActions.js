/*
 * projectActions: one wrapper per model operation, bound to the open project.
 *
 *   projectActions.updateRegion('collar', { color: '#6b1e2e' }, { mergeKey: 'collar.color' })
 *
 * Each wrapper takes the operation's arguments without the project (plus an
 * optional trailing { mergeKey }) and returns true when the document changed.
 * Exceptions: the copy* readers return the copied data, and the add /
 * duplicate / paste / group wrappers return the new id(s) (null / [] for a no-op).
 */
import { findMotif, getBorderLayer, getPrintLayer, operations } from '@/model';
import { createId, isValidId } from '@/utils';
import { useProjectStore } from './projectStore.js';

const READERS = new Set(['copyRegionStyle', 'copyBorderStyle', 'copyMotifs']);

const apply = (operation, ...args) => useProjectStore.getState().apply(operation, ...args);
const current = () => useProjectStore.getState().project;
const idFor = (candidate, prefix) =>
  isValidId(candidate) && candidate.startsWith(`${prefix}_`) ? candidate : createId(prefix);
const partialOf = (value) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {};

/** @type {Record<string, (...args: unknown[]) => unknown>} */
export const projectActions = {};

for (const [name, operation] of Object.entries(operations)) {
  projectActions[name] = READERS.has(name)
    ? (...args) => (current() ? operation(current(), ...args) : null)
    : (...args) => apply(operation, ...args);
}

/** @returns {string|null} id of the new print layer */
projectActions.addPrintLayer = (regionId, partial, options) => {
  const id = idFor(partialOf(partial).id, 'lyr');
  apply(
    operations.addPrintLayer,
    regionId,
    { ...partialOf(partial), id },
    ...(options ? [options] : []),
  );
  return getPrintLayer(current(), regionId, id) ? id : null;
};

/** @returns {string|null} id of the new border layer */
projectActions.addBorderLayer = (slotId, partial, options) => {
  const id = idFor(partialOf(partial).id, 'lyr');
  apply(
    operations.addBorderLayer,
    slotId,
    { ...partialOf(partial), id },
    ...(options ? [options] : []),
  );
  return getBorderLayer(current(), slotId, id) ? id : null;
};

/** @returns {string|null} id of the copy */
projectActions.duplicatePrintLayer = (regionId, layerId) => {
  const newId = createId('lyr');
  apply(operations.duplicatePrintLayer, regionId, layerId, { newId });
  return getPrintLayer(current(), regionId, newId) ? newId : null;
};

/** @returns {string|null} id of the copy */
projectActions.duplicateBorderLayer = (slotId, layerId) => {
  const newId = createId('lyr');
  apply(operations.duplicateBorderLayer, slotId, layerId, { newId });
  return getBorderLayer(current(), slotId, newId) ? newId : null;
};

/** @returns {string|null} id of the placed motif */
projectActions.addMotif = (view, partial, options) => {
  const id = idFor(partialOf(partial).id, 'mtf');
  apply(operations.addMotif, view, { ...partialOf(partial), id }, ...(options ? [options] : []));
  return findMotif(current(), id) ? id : null;
};

const createdIds = (ids) => ids.filter((id) => findMotif(current(), id));

/** @returns {string[]} ids of the copies (z order), [] when nothing was duplicated */
projectActions.duplicateMotifs = (view, ids, { offset } = {}) => {
  const newIds = (Array.isArray(ids) ? ids : []).map(() => createId('mtf'));
  apply(operations.duplicateMotifs, view, ids, { newIds, offset });
  return createdIds(newIds);
};

/** @returns {string[]} ids of the pasted instances, [] when nothing was pasted */
projectActions.pasteMotifs = (view, items, { offset } = {}) => {
  const newIds = (Array.isArray(items) ? items : []).map(() => createId('mtf'));
  apply(operations.pasteMotifs, view, items, { newIds, offset });
  return createdIds(newIds);
};

/** @returns {string|null} the group id, or null when fewer than two motifs were given */
projectActions.groupMotifs = (view, ids) => {
  apply(operations.groupMotifs, view, ids, { groupId: createId('grp') });
  const members = (Array.isArray(ids) ? ids : [])
    .map((id) => findMotif(current(), id))
    .filter((f) => f?.view === view);
  const groupId = members[0]?.motif.groupId ?? null;
  return groupId && members.length >= 2 && members.every((m) => m.motif.groupId === groupId)
    ? groupId
    : null;
};
