/*
 * Rectangle helpers for placed motifs, marquee selection and groups. All
 * values are garment units. Rects are { x, y, width, height }.
 */
import { toRadians } from '@/utils';

/**
 * Axis-aligned bounds of a placed motif, including its rotation.
 * @param {{ x: number, y: number, width: number, height: number, rotation?: number }} instance
 */
export function motifBounds(instance) {
  const w = Math.abs(instance.width);
  const h = Math.abs(instance.height);
  const r = toRadians(instance.rotation ?? 0);
  const cos = Math.abs(Math.cos(r));
  const sin = Math.abs(Math.sin(r));
  const bw = w * cos + h * sin;
  const bh = w * sin + h * cos;
  return { x: instance.x - bw / 2, y: instance.y - bh / 2, width: bw, height: bh };
}

/** Smallest rect containing every rect; null for an empty list. */
export function unionBounds(rects) {
  const list = rects.filter(Boolean);
  if (!list.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const r of list) {
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.width);
    maxY = Math.max(maxY, r.y + r.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** True when the rects overlap (touching edges count). */
export function rectsIntersect(a, b) {
  return a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height;
}

/** Normalised rect spanning two corner points, in any drag direction. */
export function rectFromPoints(a, b) {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

/** Moves a rect by (dx, dy). */
export function translateRect(rect, dx, dy) {
  return { ...rect, x: rect.x + dx, y: rect.y + dy };
}

/**
 * Ids of the visible motifs whose bounds touch the marquee. Locked motifs are
 * skipped unless `includeLocked` (they are selected from the layers list).
 * @param {Array<object>} instances
 * @param {{ x: number, y: number, width: number, height: number }} rect
 * @param {{ includeLocked?: boolean }} [options]
 */
export function motifsInRect(instances, rect, { includeLocked = false } = {}) {
  return instances
    .filter((m) => m.visible !== false && (includeLocked || !m.locked))
    .filter((m) => rectsIntersect(motifBounds(m), rect))
    .map((m) => m.id);
}

/**
 * Adds every member of any group touched by `ids` (instances sharing a groupId
 * select and move together). Keeps document order.
 * @param {string[]} ids
 * @param {Array<{ id: string, groupId?: string|null }>} instances
 */
export function expandToGroups(ids, instances) {
  const wanted = new Set(ids);
  const groups = new Set(instances.filter((m) => wanted.has(m.id) && m.groupId).map((m) => m.groupId));
  return instances.filter((m) => wanted.has(m.id) || (m.groupId && groups.has(m.groupId))).map((m) => m.id);
}

/** Centre point of a rect. */
export function rectCenter(rect) {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

/**
 * Copies of motifs moved together so the centre of their bounds lands on
 * `point` (e.g. "paste here" at the pointer). Returns the input when empty.
 * @param {object[]} motifs
 * @param {{x:number,y:number}|null} point
 */
export function centerMotifsAt(motifs, point) {
  const box = unionBounds(motifs.map(motifBounds));
  if (!box || !point) return motifs;
  const c = rectCenter(box);
  const dx = point.x - c.x;
  const dy = point.y - c.y;
  return motifs.map((m) => ({ ...m, x: m.x + dx, y: m.y + dy }));
}
