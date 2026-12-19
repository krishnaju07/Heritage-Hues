/*
 * Layer ordering. Documents store layers bottom → top (array order = paint
 * order); every list in the inspector shows them top → bottom, like Figma.
 * These helpers translate between the two. Z-order commands for placed motifs
 * (forward, backward, front, back) live in the model (reorderMotifs).
 */

/**
 * New array with the item at `from` moved to `to` (indices clamped).
 * @template T
 * @param {T[]} list
 * @param {number} from
 * @param {number} to
 * @returns {T[]}
 */
export function moveItem(list, from, to) {
  if (from < 0 || from >= list.length) return list;
  const target = Math.max(0, Math.min(list.length - 1, to));
  if (target === from) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(target, 0, item);
  return next;
}

/**
 * Top-first view of a bottom-first array, each entry tagged with its document index.
 * @template T
 * @param {T[]} list
 * @returns {Array<{ item: T, docIndex: number }>}
 */
export function toStack(list) {
  return list.map((item, docIndex) => ({ item, docIndex })).reverse();
}

/**
 * Bottom-first id order after dropping `draggedId` above or below `targetId`
 * in a top-first list. Returns the original array when nothing changes.
 * @param {string[]} docIds         bottom-first ids
 * @param {string} draggedId
 * @param {string} targetId
 * @param {'above'|'below'} position  relative to the target row on screen
 */
export function reorderByDrop(docIds, draggedId, targetId, position) {
  if (draggedId === targetId) return docIds;
  const stack = [...docIds].reverse();
  const from = stack.indexOf(draggedId);
  if (from < 0 || !stack.includes(targetId)) return docIds;
  stack.splice(from, 1);
  const targetIndex = stack.indexOf(targetId);
  stack.splice(position === 'above' ? targetIndex : targetIndex + 1, 0, draggedId);
  const next = stack.reverse();
  return next.every((id, i) => id === docIds[i]) ? docIds : next;
}
