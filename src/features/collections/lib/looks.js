import { SEASONS } from '@/constants';
import { sortProjects } from '@/features/projects/lib/projectList.js';

/*
 * Pure helpers for collection pages. A "look" here is either a SampleLook from the lookbook
 * (season on `look.season`) or a ProjectMeta (season on `look.look.season`); callers pass the
 * accessor so one set of helpers serves both.
 */

export const LOOK_SORTS = Object.freeze([
  { id: 'order', label: 'Collection order' },
  { id: 'recent', label: 'Recently edited' },
  { id: 'name', label: 'Name (A–Z)' },
]);

export const ALL_SEASONS = 'all';

const SEASON_LABELS = new Map(SEASONS.map((s) => [s.id, s.label]));

/** "Spring / Summer" for 'spring-summer'; '' for null or unknown ids. */
export function seasonLabel(seasonId) {
  return SEASON_LABELS.get(seasonId) ?? '';
}

/** Season of a ProjectMeta or full Project. */
export const projectSeason = (project) => project?.look?.season ?? null;

/** Season of a SampleLook. */
export const sampleSeason = (look) => look?.season ?? null;

/**
 * Season chips for the looks on screen: "All" plus every season that occurs, in SEASONS order.
 * @returns {Array<{ id: string, label: string, count: number }>}
 */
export function seasonChips(looks, getSeason) {
  const counts = new Map();
  for (const look of looks ?? []) {
    const id = getSeason(look);
    if (SEASON_LABELS.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const chips = SEASONS.filter((s) => counts.has(s.id)).map((s) => ({
    ...s,
    count: counts.get(s.id),
  }));
  return [{ id: ALL_SEASONS, label: 'All seasons', count: (looks ?? []).length }, ...chips];
}

/** Looks in one season; ALL_SEASONS (or empty) keeps everything. */
export function filterBySeason(looks, seasonId, getSeason) {
  if (!seasonId || seasonId === ALL_SEASONS) return [...(looks ?? [])];
  return (looks ?? []).filter((look) => getSeason(look) === seasonId);
}

/**
 * A collection's looks in its own order: `projectIds` resolved against the ProjectMeta list.
 * Ids whose project no longer exists are skipped.
 */
export function collectionLooks(collection, projects) {
  const byId = new Map((projects ?? []).map((p) => [p.id, p]));
  return (collection?.projectIds ?? []).map((id) => byId.get(id)).filter(Boolean);
}

/** Sort user looks: 'order' keeps the collection order, others reuse the project sorts. */
export function sortLooks(looks, sortId) {
  if (sortId === 'recent' || sortId === 'name') return sortProjects(looks, sortId);
  return [...(looks ?? [])];
}

/**
 * Immutable move of one item. Out-of-range indexes are clamped; a no-op returns a copy.
 * @template T
 * @param {T[]} list
 * @param {number} from
 * @param {number} to
 * @returns {T[]}
 */
export function moveItem(list, from, to) {
  const next = [...(list ?? [])];
  if (from < 0 || from >= next.length) return next;
  const target = Math.max(0, Math.min(next.length - 1, to));
  const [item] = next.splice(from, 1);
  next.splice(target, 0, item);
  return next;
}

/**
 * Display list for FABRIC / DETAILS: sample looks store arrays, user looks store one string
 * ("Silk · Cotton-linen" or one item per line).
 * @param {string|string[]|null|undefined} value
 * @returns {string[]}
 */
export function toDisplayList(value) {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value !== 'string') return [];
  return value
    .split(/\s*(?:·|\n|;)\s*/)
    .map((v) => v.trim())
    .filter(Boolean);
}
