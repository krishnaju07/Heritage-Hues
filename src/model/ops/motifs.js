/*
 * Placed-motif operations ("Individual motifs" layer), per view. Pure and
 * immutable. Canvas-style manipulations (move, batch transform, flip) skip
 * locked instances; inspector-style edits (updateMotif/s) and removal act on
 * whatever ids they are given.
 */
import { CAPS } from '@/constants';
import { clamp, createId } from '@/utils';
import { DUPLICATE_OFFSET, MOTIF_BOUNDS } from '../defaults.js';
import { createContext } from '../internal/context.js';
import { isDeepEqual } from '../internal/equal.js';
import { isIdWithPrefix, isPlainObject, readNumber, readOwn } from '../internal/fields.js';
import { normalizeMotifInstance } from '../normalize/motif.js';
import { normalizeSource } from '../normalize/source.js';
import { findMotif } from '../selectors.js';
import { editContext, garmentOf, idSet, isView, mergePatch, setViewMotifs } from './shared.js';

/** Apply `update(list)` to a view's motif list. */
export function withMotifs(project, view, update) {
  if (!isView(view)) return project;
  const list = project.motifs[view];
  const next = update(list);
  return next === list ? project : setViewMotifs(project, view, next);
}

/** Map instances matching `predicate`; unchanged instances keep their reference. */
export function mapMotifs(list, predicate, transform) {
  let changed = false;
  const next = list.map((motif) => {
    if (!predicate(motif)) return motif;
    const updated = transform(motif);
    if (!updated || updated === motif || isDeepEqual(updated, motif)) return motif;
    changed = true;
    return updated;
  });
  return changed ? next : list;
}

/** Move an instance's centre, clamped to MOTIF_BOUNDS. */
export function placeMotif(motif, x, y) {
  const nx = clamp(x, MOTIF_BOUNDS.minX, MOTIF_BOUNDS.maxX);
  const ny = clamp(y, MOTIF_BOUNDS.minY, MOTIF_BOUNDS.maxY);
  return nx === motif.x && ny === motif.y ? motif : { ...motif, x: nx, y: ny };
}

const isTaken = (project, id) => findMotif(project, id) !== null;

/**
 * Place a new motif on top of a view (no-op at CAPS.motifsPerView or for an
 * unknown explicit source). Pass `partial.id` ('mtf_…') to know the new id.
 */
export function addMotif(project, view, partial = {}) {
  if (!isPlainObject(partial) || !isView(view)) return project;
  if (Object.hasOwn(partial, 'source') && !normalizeSource(partial.source)) return project;
  if (project.motifs[view].length >= CAPS.motifsPerView) return project;
  const motif = normalizeMotifInstance(partial, editContext(project));
  const id = isTaken(project, motif.id) ? createId('mtf') : motif.id;
  return setViewMotifs(project, view, [...project.motifs[view], { ...motif, id }]);
}

/**
 * Apply the same patch to several instances (recolour, opacity, blend, clip,
 * name, lock, visibility …). `colors` merges per slot; null clears a slot.
 */
export function updateMotifs(project, view, ids, patch) {
  if (!isPlainObject(patch)) return project;
  const wanted = idSet(ids);
  const ctx = editContext(project);
  return withMotifs(project, view, (list) =>
    mapMotifs(
      list,
      (m) => wanted.has(m.id),
      (m) => normalizeMotifInstance(mergePatch(m, patch), ctx, { base: m }),
    ),
  );
}

/** Patch one instance. */
export function updateMotif(project, view, id, patch) {
  return updateMotifs(project, view, [id], patch);
}

/**
 * Commit per-instance changes in one step, e.g. the result of a Transformer
 * drag: `[{ id, x, y, width, height, rotation }, …]`. Locked instances are skipped.
 */
export function updateMotifsBatch(project, view, changes) {
  if (!Array.isArray(changes)) return project;
  const byId = new Map();
  for (const change of changes.slice(0, CAPS.motifsPerView * 2)) {
    const id = readOwn(change, 'id');
    if (typeof id === 'string') byId.set(id, change);
  }
  const ctx = editContext(project);
  return withMotifs(project, view, (list) =>
    mapMotifs(
      list,
      (m) => byId.has(m.id) && !m.locked,
      (m) => normalizeMotifInstance(mergePatch(m, byId.get(m.id)), ctx, { base: m }),
    ),
  );
}

/** Nudge instances by (dx, dy) garment units; locked instances stay. */
export function moveMotifsBy(project, view, ids, dx, dy) {
  const ddx = readNumber(dx, 0);
  const ddy = readNumber(dy, 0);
  if (ddx === 0 && ddy === 0) return project;
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) =>
    mapMotifs(
      list,
      (m) => wanted.has(m.id) && !m.locked,
      (m) => placeMotif(m, m.x + ddx, m.y + ddy),
    ),
  );
}

/** Remove instances from a view. */
export function removeMotifs(project, view, ids) {
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) => {
    const next = list.filter((m) => !wanted.has(m.id));
    return next.length === list.length ? list : next;
  });
}

/** Toggle flipX ('x') or flipY ('y') on instances; locked instances stay. */
export function flipMotifs(project, view, ids, axis) {
  const key = axis === 'x' ? 'flipX' : axis === 'y' ? 'flipY' : null;
  if (!key) return project;
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) =>
    mapMotifs(
      list,
      (m) => wanted.has(m.id) && !m.locked,
      (m) => ({ ...m, [key]: !m[key] }),
    ),
  );
}

/** Lock or unlock instances. */
export function setMotifsLocked(project, view, ids, locked) {
  return updateMotifs(project, view, ids, { locked: Boolean(locked) });
}

/** Show or hide instances. */
export function setMotifsVisible(project, view, ids, visible) {
  return updateMotifs(project, view, ids, { visible: Boolean(visible) });
}

/**
 * Copies of instances with new ids, offset, and group ids remapped so copied
 * groups stay groups of their own.
 */
function cloneMotifs(project, items, { newIds = [], offset = DUPLICATE_OFFSET } = {}) {
  // Strict: clipboard items whose source no longer resolves are dropped, not replaced.
  const ctx = createContext({ garment: garmentOf(project), strict: true });
  const step = readNumber(offset, DUPLICATE_OFFSET, -600, 600);
  const groups = new Map();
  const used = new Set();
  return items
    .map((item, index) => normalizeMotifInstance(item, ctx, { path: `paste[${index}]` }))
    .filter(Boolean)
    .map((motif, index) => {
      const wanted = Array.isArray(newIds) ? newIds[index] : undefined;
      let id =
        isIdWithPrefix(wanted, 'mtf') && !used.has(wanted) && !isTaken(project, wanted)
          ? wanted
          : createId('mtf');
      while (used.has(id) || isTaken(project, id)) id = createId('mtf');
      used.add(id);
      if (motif.groupId && !groups.has(motif.groupId)) groups.set(motif.groupId, createId('grp'));
      const placed = placeMotif(motif, motif.x + step, motif.y + step);
      return { ...placed, id, groupId: motif.groupId ? groups.get(motif.groupId) : null };
    });
}

/**
 * Duplicate instances (offset +24, +24). Copies are inserted right above the
 * top-most original, keeping their relative order. No-op when the copies would
 * exceed CAPS.motifsPerView.
 * @param {{ newIds?: string[], offset?: number }} [options] newIds[i] is used for the i-th copy (z order)
 */
export function duplicateMotifs(project, view, ids, options = {}) {
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) => {
    const originals = list.filter((m) => wanted.has(m.id));
    if (!originals.length || list.length + originals.length > CAPS.motifsPerView) return list;
    const copies = cloneMotifs(project, originals, options);
    let top = -1;
    list.forEach((m, i) => {
      if (wanted.has(m.id)) top = i;
    });
    return [...list.slice(0, top + 1), ...copies, ...list.slice(top + 1)];
  });
}

/** Detached deep copies of instances for the clipboard, z order (not an edit). */
export function copyMotifs(project, view, ids) {
  const wanted = idSet(ids);
  if (!isView(view)) return [];
  return structuredClone(project.motifs[view].filter((m) => wanted.has(m.id)));
}

/**
 * Paste clipboard instances on top of a view (re-validated, new ids, offset).
 * No-op when they would exceed CAPS.motifsPerView.
 * @param {{ newIds?: string[], offset?: number }} [options]
 */
export function pasteMotifs(project, view, items, options = {}) {
  if (!Array.isArray(items) || items.length === 0) return project;
  return withMotifs(project, view, (list) => {
    if (list.length + items.length > CAPS.motifsPerView) return list;
    const copies = cloneMotifs(project, items, options);
    return copies.length ? [...list, ...copies] : list;
  });
}
