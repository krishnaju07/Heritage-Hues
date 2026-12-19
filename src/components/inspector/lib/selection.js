/*
 * Selection facts the motif inspector needs to enable its commands. The model
 * (alignMotifs, distributeMotifs) moves groups as one unit and never moves
 * locked instances; these counts follow the same rules.
 */

/**
 * Number of units that align / distribute would move: one per group, one per
 * ungrouped instance, locked instances excluded.
 * @param {Array<{ id: string, groupId?: string|null, locked?: boolean }>} motifs
 */
export function countMovableUnits(motifs) {
  const keys = new Set();
  for (const motif of motifs) if (!motif.locked) keys.add(motif.groupId ?? motif.id);
  return keys.size;
}

/**
 * Group state of a selection: whether Group and Ungroup make sense.
 * @param {Array<{ groupId?: string|null }>} motifs
 * @returns {{ canGroup: boolean, canUngroup: boolean }}
 */
export function groupState(motifs) {
  const groupIds = new Set(motifs.map((m) => m.groupId).filter(Boolean));
  const oneWholeGroup = groupIds.size === 1 && motifs.every((m) => m.groupId);
  return { canGroup: motifs.length >= 2 && !oneWholeGroup, canUngroup: groupIds.size > 0 };
}

/**
 * Shared value of a field across a selection, or null when the values differ.
 * @template T
 * @param {object[]} items
 * @param {(item: object) => T} read
 * @returns {T | null}
 */
export function sharedValue(items, read) {
  if (items.length === 0) return null;
  const first = read(items[0]);
  return items.every((item) => read(item) === first) ? first : null;
}
