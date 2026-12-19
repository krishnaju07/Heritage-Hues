/*
 * Generic immutable list operations for layer stacks (print layers of a
 * region, decorative layers of a border). Each returns the same array when
 * nothing changed.
 */
import { clamp, createId } from '@/utils';
import { isDeepEqual } from '../internal/equal.js';
import { isIdWithPrefix } from '../internal/fields.js';

/** Append a layer when below the cap; ids that collide are replaced. */
export function appendLayer(list, layer, cap) {
  if (!layer || list.length >= cap) return list;
  const taken = list.some((l) => l.id === layer.id);
  return [...list, taken ? { ...layer, id: createId('lyr') } : layer];
}

/** Replace the layer with `id` by `update(layer)`; same list when unchanged or missing. */
export function updateLayer(list, id, update) {
  const index = list.findIndex((l) => l.id === id);
  if (index === -1) return list;
  const next = update(list[index]);
  if (!next || next === list[index] || isDeepEqual(next, list[index])) return list;
  const copy = list.slice();
  copy[index] = next;
  return copy;
}

/** Remove the layer with `id`; same list when missing. */
export function removeLayer(list, id) {
  const next = list.filter((l) => l.id !== id);
  return next.length === list.length ? list : next;
}

/** Insert a copy (new id) right above the layer with `id`, below the cap. */
export function duplicateLayer(list, id, cap, newId) {
  const index = list.findIndex((l) => l.id === id);
  if (index === -1 || list.length >= cap) return list;
  const taken = new Set(list.map((l) => l.id));
  const copyId = isIdWithPrefix(newId, 'lyr') && !taken.has(newId) ? newId : createId('lyr');
  const copy = { ...structuredClone(list[index]), id: copyId };
  return [...list.slice(0, index + 1), copy, ...list.slice(index + 1)];
}

/** Move the layer with `id` to `toIndex` (clamped); same list when the order is unchanged. */
export function moveLayer(list, id, toIndex) {
  const from = list.findIndex((l) => l.id === id);
  if (from === -1 || typeof toIndex !== 'number' || !Number.isFinite(toIndex)) return list;
  const to = clamp(Math.round(toIndex), 0, list.length - 1);
  if (to === from) return list;
  const copy = list.slice();
  const [layer] = copy.splice(from, 1);
  copy.splice(to, 0, layer);
  return copy;
}
