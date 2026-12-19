/*
 * Collection membership rules. A project's `collectionId` says which
 * collection it belongs to; the collection's `projectIds` gives the order.
 * reconcile() makes the two agree after any outside change (a project created
 * from the studio with a collection id, a deleted project, a damaged record).
 */
import { CAPS } from '@/constants';

const oldestFirst = (a, b) =>
  a.updatedAt === b.updatedAt ? 0 : a.updatedAt < b.updatedAt ? -1 : 1;

/**
 * @param {object[]} collections validated Collections
 * @param {object[]} metas ProjectMeta list
 * @returns {{ collections: object[], changed: object[] }} reconciled collections and the ones that changed
 */
export function reconcileCollections(collections, metas) {
  const membersOf = new Map(collections.map((c) => [c.id, []]));
  for (const meta of metas) membersOf.get(meta.collectionId)?.push(meta);
  const changed = [];
  const next = collections.map((collection) => {
    const members = membersOf.get(collection.id);
    const memberIds = new Set(members.map((m) => m.id));
    const ordered = collection.projectIds.filter((id) => memberIds.has(id));
    const known = new Set(ordered);
    const appended = members
      .filter((m) => !known.has(m.id))
      .sort(oldestFirst)
      .map((m) => m.id);
    const projectIds = [...ordered, ...appended].slice(0, CAPS.collectionLooks);
    const coverProjectId = projectIds.includes(collection.coverProjectId)
      ? collection.coverProjectId
      : null;
    const same =
      coverProjectId === collection.coverProjectId &&
      projectIds.length === collection.projectIds.length &&
      projectIds.every((id, i) => id === collection.projectIds[i]);
    if (same) return collection;
    const repaired = { ...collection, projectIds, coverProjectId };
    changed.push(repaired);
    return repaired;
  });
  return { collections: next, changed };
}

/** Metas of a collection's looks in collection order. */
export function looksOf(collection, metas) {
  if (!collection) return [];
  const byId = new Map(metas.map((m) => [m.id, m]));
  return collection.projectIds.map((id) => byId.get(id)).filter(Boolean);
}

/** Metas that belong to no existing collection ("Unfiled"). */
export function unfiledProjects(collections, metas) {
  const ids = new Set(collections.map((c) => c.id));
  return metas.filter((m) => !m.collectionId || !ids.has(m.collectionId));
}

/** New order: the given ids (members only, de-duplicated) followed by any members left out. */
export function reorderIds(current, requested) {
  const members = new Set(current);
  const front = [...new Set(Array.isArray(requested) ? requested : [])].filter((id) =>
    members.has(id),
  );
  const placed = new Set(front);
  return [...front, ...current.filter((id) => !placed.has(id))];
}
