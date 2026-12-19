/*
 * Read-only queries over a Project. They never allocate when they can return
 * a reference from the document, so React selectors built on them stay stable.
 */
import { CAPS, VIEWS } from '@/constants';
import { sourceId } from './normalize/source.js';

const EMPTY = Object.freeze([]);

const isView = (view) => VIEWS.includes(view);

/**
 * @param {object|null} project
 * @param {string} regionId
 * @returns {object|null} RegionStyle
 */
export function getRegionStyle(project, regionId) {
  const regions = project?.regions;
  return regions && typeof regionId === 'string' && Object.hasOwn(regions, regionId)
    ? regions[regionId]
    : null;
}

/**
 * @param {object|null} project
 * @param {string} slotId
 * @returns {object|null} BorderStyle
 */
export function getBorderStyle(project, slotId) {
  const borders = project?.borders;
  return borders && typeof slotId === 'string' && Object.hasOwn(borders, slotId)
    ? borders[slotId]
    : null;
}

/**
 * Motif instances of a view, bottom → top. Returns a shared frozen empty array when there are none.
 * @param {object|null} project
 * @param {'front'|'back'} view
 * @returns {object[]}
 */
export function getViewMotifs(project, view) {
  if (!project || !isView(view)) return EMPTY;
  return project.motifs?.[view] ?? EMPTY;
}

/**
 * Locate a motif instance in either view.
 * @param {object|null} project
 * @param {string} id
 * @returns {{ view: 'front'|'back', index: number, motif: object } | null}
 */
export function findMotif(project, id) {
  if (!project || typeof id !== 'string') return null;
  for (const view of VIEWS) {
    const motifs = getViewMotifs(project, view);
    const index = motifs.findIndex((m) => m.id === id);
    if (index !== -1) return { view, index, motif: motifs[index] };
  }
  return null;
}

/** Print layer of a region, or null. */
export function getPrintLayer(project, regionId, layerId) {
  return getRegionStyle(project, regionId)?.prints.find((l) => l.id === layerId) ?? null;
}

/** Border layer of a slot, or null. */
export function getBorderLayer(project, slotId, layerId) {
  return getBorderStyle(project, slotId)?.layers.find((l) => l.id === layerId) ?? null;
}

/**
 * Instances of `view` whose ids are in `ids`, in z order (bottom → top).
 * @returns {object[]}
 */
export function getMotifsByIds(project, view, ids) {
  if (!Array.isArray(ids) || ids.length === 0) return EMPTY;
  const wanted = new Set(ids);
  return getViewMotifs(project, view).filter((m) => wanted.has(m.id));
}

/**
 * Ids extended with every member of the groups they belong to (selection
 * semantics: clicking one grouped motif selects the whole group). Z order.
 * @returns {string[]}
 */
export function expandToGroups(project, view, ids) {
  const motifs = getViewMotifs(project, view);
  const wanted = new Set(Array.isArray(ids) ? ids : []);
  const groups = new Set(motifs.filter((m) => wanted.has(m.id) && m.groupId).map((m) => m.groupId));
  return motifs
    .filter((m) => wanted.has(m.id) || (m.groupId && groups.has(m.groupId)))
    .map((m) => m.id);
}

/** True when `count` more motifs fit in the view (CAPS.motifsPerView). */
export function canAddMotifs(project, view, count = 1) {
  return (
    Boolean(project) &&
    isView(view) &&
    getViewMotifs(project, view).length + count <= CAPS.motifsPerView
  );
}

/**
 * Every distinct Source the project draws (print layers, border layers, placed
 * motifs of both views), in first-use order. Used to preload images.
 * @param {object|null} project
 * @returns {object[]} Source[]
 */
export function listUsedSources(project) {
  if (!project) return [];
  const seen = new Map();
  const add = (source) => {
    const key = sourceId(source);
    if (key && !seen.has(key)) seen.set(key, source);
  };
  for (const region of Object.values(project.regions ?? {}))
    region.prints.forEach((l) => add(l.source));
  for (const border of Object.values(project.borders ?? {}))
    border.layers.forEach((l) => add(l.source));
  for (const view of VIEWS) getViewMotifs(project, view).forEach((m) => add(m.source));
  return [...seen.values()];
}

/** Distinct uploaded asset ids the project references. */
export function listUsedAssetIds(project) {
  return listUsedSources(project)
    .filter((s) => s.kind === 'asset')
    .map((s) => s.assetId);
}
