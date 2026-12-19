/*
 * Arrangement of placed motifs: z order, groups, alignment and distribution.
 * Groups are flat: instances sharing a groupId select, move, align and
 * distribute as one unit. Locked instances never move.
 */
import { createId, toRadians } from '@/utils';
import { isIdWithPrefix, isPlainObject, readNumber } from '../internal/fields.js';
import { moveLayer } from './layers.js';
import { mapMotifs, placeMotif, withMotifs } from './motifs.js';
import { idSet } from './shared.js';

const DIRECTIONS = ['forward', 'backward', 'front', 'back'];
const ALIGNMENTS = ['left', 'center', 'right', 'top', 'middle', 'bottom'];

/**
 * Change z order of instances: 'forward' / 'backward' one step past the next
 * unselected neighbour, 'front' / 'back' to the top / bottom (relative order kept).
 */
export function reorderMotifs(project, view, ids, direction) {
  if (!DIRECTIONS.includes(direction)) return project;
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) => {
    const isSel = (m) => wanted.has(m.id);
    if (direction === 'front') return [...list.filter((m) => !isSel(m)), ...list.filter(isSel)];
    if (direction === 'back') return [...list.filter(isSel), ...list.filter((m) => !isSel(m))];
    const next = list.slice();
    const swap = (i, j) => ([next[i], next[j]] = [next[j], next[i]]);
    if (direction === 'forward') {
      for (let i = next.length - 2; i >= 0; i -= 1)
        if (isSel(next[i]) && !isSel(next[i + 1])) swap(i, i + 1);
    } else {
      for (let i = 1; i < next.length; i += 1)
        if (isSel(next[i]) && !isSel(next[i - 1])) swap(i, i - 1);
    }
    return next;
  });
}

/** Move one instance to `toIndex` in the view's stack (0 = bottom): layers-panel drag. */
export function moveMotifToIndex(project, view, id, toIndex) {
  return withMotifs(project, view, (list) => moveLayer(list, id, toIndex));
}

/**
 * Group two or more instances. Members become contiguous at the position of
 * the top-most member. No-op when they already form exactly that group.
 * @param {{ groupId?: string }} [options] 'grp_…' id to use (generated otherwise)
 */
export function groupMotifs(project, view, ids, { groupId } = {}) {
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) => {
    const members = list.filter((m) => wanted.has(m.id));
    if (members.length < 2) return list;
    const shared = members[0].groupId;
    const alreadyGroup =
      shared &&
      members.every((m) => m.groupId === shared) &&
      list.filter((m) => m.groupId === shared).length === members.length;
    const id = alreadyGroup ? shared : isIdWithPrefix(groupId, 'grp') ? groupId : createId('grp');
    let top = -1;
    list.forEach((m, i) => {
      if (wanted.has(m.id)) top = i;
    });
    const grouped = members.map((m) => (m.groupId === id ? m : { ...m, groupId: id }));
    const below = list.slice(0, top + 1).filter((m) => !wanted.has(m.id));
    const next = [...below, ...grouped, ...list.slice(top + 1)];
    return next.every((m, i) => m === list[i]) ? list : next;
  });
}

/** Dissolve every group touched by `ids` (all members lose their groupId). */
export function ungroupMotifs(project, view, ids) {
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) => {
    const groups = new Set(list.filter((m) => wanted.has(m.id) && m.groupId).map((m) => m.groupId));
    if (!groups.size) return list;
    return mapMotifs(
      list,
      (m) => groups.has(m.groupId),
      (m) => ({ ...m, groupId: null }),
    );
  });
}

/** Axis-aligned bounds of a rotated instance. */
export function motifBounds(motif) {
  const angle = toRadians(motif.rotation);
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const w = motif.width * cos + motif.height * sin;
  const h = motif.width * sin + motif.height * cos;
  return {
    minX: motif.x - w / 2,
    maxX: motif.x + w / 2,
    minY: motif.y - h / 2,
    maxY: motif.y + h / 2,
  };
}

function unionBounds(boxes) {
  return {
    minX: Math.min(...boxes.map((b) => b.minX)),
    maxX: Math.max(...boxes.map((b) => b.maxX)),
    minY: Math.min(...boxes.map((b) => b.minY)),
    maxY: Math.max(...boxes.map((b) => b.maxY)),
  };
}

/** Selected, unlocked instances collected into units (a group is one unit). */
function collectUnits(list, wanted) {
  const units = new Map();
  for (const motif of list) {
    if (!wanted.has(motif.id) || motif.locked) continue;
    const key = motif.groupId ?? motif.id;
    if (!units.has(key)) units.set(key, { ids: new Set(), motifs: [] });
    units.get(key).ids.add(motif.id);
    units.get(key).motifs.push(motif);
  }
  return [...units.values()].map((unit) => ({
    ...unit,
    box: unionBounds(unit.motifs.map(motifBounds)),
  }));
}

/** Move every member of each unit by the unit's delta. */
function shiftUnits(list, deltas) {
  const byId = new Map();
  for (const { unit, dx, dy } of deltas) for (const id of unit.ids) byId.set(id, { dx, dy });
  return mapMotifs(
    list,
    (m) => byId.has(m.id),
    (m) => placeMotif(m, m.x + byId.get(m.id).dx, m.y + byId.get(m.id).dy),
  );
}

const toFrame = (bounds) => {
  if (!isPlainObject(bounds)) return null;
  const x = readNumber(bounds.x, NaN);
  const y = readNumber(bounds.y, NaN);
  const width = readNumber(bounds.width, NaN);
  const height = readNumber(bounds.height, NaN);
  if (![x, y, width, height].every(Number.isFinite) || width < 0 || height < 0) return null;
  return { minX: x, maxX: x + width, minY: y, maxY: y + height };
};

/**
 * Align instances (groups as units) to the selection's bounds, or to `bounds`
 * ({ x, y, width, height }, e.g. the garment silhouette) when given.
 * @param {'left'|'center'|'right'|'top'|'middle'|'bottom'} alignment
 * @param {{ bounds?: { x: number, y: number, width: number, height: number } }} [options]
 */
export function alignMotifs(project, view, ids, alignment, { bounds } = {}) {
  if (!ALIGNMENTS.includes(alignment)) return project;
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) => {
    const units = collectUnits(list, wanted);
    const frame =
      toFrame(bounds) ?? (units.length >= 2 ? unionBounds(units.map((u) => u.box)) : null);
    if (!units.length || !frame) return list;
    const deltas = units.map((unit) => {
      const { box } = unit;
      const target = {
        left: [frame.minX - box.minX, 0],
        center: [(frame.minX + frame.maxX) / 2 - (box.minX + box.maxX) / 2, 0],
        right: [frame.maxX - box.maxX, 0],
        top: [0, frame.minY - box.minY],
        middle: [0, (frame.minY + frame.maxY) / 2 - (box.minY + box.maxY) / 2],
        bottom: [0, frame.maxY - box.maxY],
      }[alignment];
      return { unit, dx: target[0], dy: target[1] };
    });
    return shiftUnits(list, deltas);
  });
}

/**
 * Distribute three or more units with equal gaps between their bounds along
 * 'horizontal' or 'vertical'. The outermost units stay where they are.
 */
export function distributeMotifs(project, view, ids, axis) {
  if (axis !== 'horizontal' && axis !== 'vertical') return project;
  const [min, max] = axis === 'horizontal' ? ['minX', 'maxX'] : ['minY', 'maxY'];
  const wanted = idSet(ids);
  return withMotifs(project, view, (list) => {
    const units = collectUnits(list, wanted);
    if (units.length < 3) return list;
    units.sort((a, b) => a.box[min] + a.box[max] - (b.box[min] + b.box[max]));
    const first = units[0].box;
    const last = units[units.length - 1].box;
    const occupied = units.reduce((sum, u) => sum + (u.box[max] - u.box[min]), 0);
    const gap = (last[max] - first[min] - occupied) / (units.length - 1);
    let cursor = first[max] + gap;
    const deltas = units.slice(1, -1).map((unit) => {
      const delta = cursor - unit.box[min];
      cursor += unit.box[max] - unit.box[min] + gap;
      return axis === 'horizontal' ? { unit, dx: delta, dy: 0 } : { unit, dx: 0, dy: delta };
    });
    return shiftUnits(list, deltas);
  });
}
