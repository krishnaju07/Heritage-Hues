/*
 * Pure helpers for listing saved designs (Projects page, Home "recent", collection grids).
 * Inputs are ProjectMeta records: { id, name, garmentId, collectionId, updatedAt, look: { season } }.
 */

export const PROJECT_SORTS = Object.freeze([
  { id: 'recent', label: 'Recently edited' },
  { id: 'name', label: 'Name (A–Z)' },
]);

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

const timeOf = (iso) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
};

/** Case- and accent-insensitive "contains" test. */
function includesLoose(haystack, needle) {
  const fold = (s) =>
    String(s ?? '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  return fold(haystack).includes(fold(needle));
}

/**
 * Filter by free-text query (matches the design name or its garment's name) and garment.
 *
 * @param {Array<object>} projects                       ProjectMeta[]
 * @param {{ query?: string, garmentId?: string|null, garmentName?: (id: string) => string }} filters
 * @returns {Array<object>} a new array; input order kept
 */
export function filterProjects(projects, { query = '', garmentId = null, garmentName } = {}) {
  const q = query.trim();
  return (projects ?? []).filter((p) => {
    if (garmentId && p.garmentId !== garmentId) return false;
    if (!q) return true;
    return (
      includesLoose(p.name, q) || (garmentName ? includesLoose(garmentName(p.garmentId), q) : false)
    );
  });
}

/**
 * Sort designs; unknown sort ids fall back to "recent". Ties break by name, then id, so the
 * order is stable across renders.
 *
 * @param {Array<object>} projects  ProjectMeta[]
 * @param {'recent'|'name'} sortId
 * @returns {Array<object>} a new array
 */
export function sortProjects(projects, sortId = 'recent') {
  const byName = (a, b) => collator.compare(a.name ?? '', b.name ?? '') || a.id.localeCompare(b.id);
  const byRecent = (a, b) => timeOf(b.updatedAt) - timeOf(a.updatedAt) || byName(a, b);
  return [...(projects ?? [])].sort(sortId === 'name' ? byName : byRecent);
}

/** The `count` most recently edited designs. */
export function recentProjects(projects, count = 4) {
  return sortProjects(projects, 'recent').slice(0, Math.max(0, count));
}

/** Garment ids that actually appear in the list, in the order of `garmentOrder`. */
export function garmentsInUse(projects, garmentOrder) {
  const used = new Set((projects ?? []).map((p) => p.garmentId));
  return garmentOrder.filter((id) => used.has(id));
}

/**
 * Keepsake frames ahead of garment designs, each group in its existing order (the Projects page
 * is "Your keepsakes", docs/EXPERIENCE.md §1).
 *
 * @param {Array<object>} projects             ProjectMeta[]
 * @param {(garmentId: string) => boolean} isFrameId
 * @returns {Array<object>} a new array
 */
export function framesFirst(projects, isFrameId) {
  const list = projects ?? [];
  const frames = list.filter((p) => isFrameId(p.garmentId));
  return frames.length ? [...frames, ...list.filter((p) => !isFrameId(p.garmentId))] : [...list];
}
