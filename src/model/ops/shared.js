/*
 * Helpers for the pure document operations: structural-sharing setters and
 * patch merging. Every setter returns the same project when nothing changed.
 */
import { VIEWS } from '@/constants';
import { lookupGarment } from '../catalog.js';
import { createContext } from '../internal/context.js';
import { isDeepEqual } from '../internal/equal.js';
import { isPlainObject, readOwn } from '../internal/fields.js';

export const IGNORE_IDS = new Set(['id']);

export const isView = (view) => VIEWS.includes(view);

/** GarmentDef of a project, or null. */
export const garmentOf = (project) => lookupGarment(project?.garmentId);

/** Non-strict normalisation context for edits (invalid patch values keep the current value). */
export const editContext = (project) => createContext({ garment: garmentOf(project) });

/** True when `regionId` is a key of the project's regions. */
export const hasRegion = (project, regionId) =>
  typeof regionId === 'string' && Object.hasOwn(project?.regions ?? {}, regionId);

/** True when `slotId` is a key of the project's borders. */
export const hasBorder = (project, slotId) =>
  typeof slotId === 'string' && Object.hasOwn(project?.borders ?? {}, slotId);

/** Replace one top-level field; same project when the value is structurally equal. */
export function setField(project, key, value) {
  if (isDeepEqual(project[key], value)) return project;
  return { ...project, [key]: value };
}

/** Replace one region style (keeps key order); same project when unchanged. */
export function setRegion(project, regionId, next, ignoreIds = false) {
  const current = project.regions[regionId];
  if (current === next || isDeepEqual(current, next, ignoreIds ? IGNORE_IDS : undefined))
    return project;
  return { ...project, regions: { ...project.regions, [regionId]: next } };
}

/** Replace one border style; same project when unchanged. */
export function setBorder(project, slotId, next, ignoreIds = false) {
  const current = project.borders[slotId];
  if (current === next || isDeepEqual(current, next, ignoreIds ? IGNORE_IDS : undefined))
    return project;
  return { ...project, borders: { ...project.borders, [slotId]: next } };
}

/** Replace the motif list of a view; same project when the list is unchanged. */
export function setViewMotifs(project, view, next) {
  const current = project.motifs[view];
  if (current === next) return project;
  if (current.length === next.length && current.every((m, i) => m === next[i])) return project;
  return { ...project, motifs: { ...project.motifs, [view]: next } };
}

/**
 * Merge a recolour patch: slot values replace, null / undefined clear a slot,
 * `null` for the whole map clears every slot.
 */
export function mergeColors(current, patch) {
  if (patch === null) return {};
  if (!isPlainObject(patch)) return current;
  return { ...current, ...patch };
}

/**
 * Shallow merge of an untrusted patch over a document object, merging the
 * named nested records one level deep and the `colors` map with mergeColors.
 * The id is never patched.
 */
export function mergePatch(current, patch, nestedKeys = []) {
  const merged = { ...current, ...patch, id: current.id };
  if (current.id === undefined) delete merged.id;
  for (const key of nestedKeys) {
    const nested = readOwn(patch, key);
    merged[key] = isPlainObject(nested) ? { ...current[key], ...nested } : current[key];
  }
  if (Object.hasOwn(patch, 'colors'))
    merged.colors = mergeColors(current.colors, readOwn(patch, 'colors'));
  return merged;
}

/** Wanted id set from an untrusted list (strings only). */
export function idSet(ids) {
  return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
}
