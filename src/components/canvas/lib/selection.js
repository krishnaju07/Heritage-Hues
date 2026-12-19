/*
 * Pure selection rules for pressing, releasing and marquee-selecting motifs,
 * and the plain-language description announced to screen readers.
 */
import { expandToGroups } from './geometry.js';

const unique = (ids) => [...new Set(ids)];

/**
 * Selection right after pressing a motif. `release` says what to do if the
 * press ends without a drag: 'toggle' removes the motif (additive press on a
 * selected motif), 'single' narrows a multi-selection to the pressed motif.
 * @param {{ selectedIds: string[], hitId: string, instances: object[], additive: boolean }} input
 * @returns {{ ids: string[], release: 'single'|'toggle'|null }}
 */
export function selectionOnMotifPress({ selectedIds, hitId, instances, additive }) {
  const groupIds = expandToGroups([hitId], instances);
  const isSelected = selectedIds.includes(hitId);
  if (additive) {
    if (isSelected) return { ids: selectedIds, release: 'toggle' };
    return { ids: unique([...selectedIds, ...groupIds]), release: null };
  }
  if (isSelected) {
    const narrows = selectedIds.some((id) => !groupIds.includes(id));
    return { ids: selectedIds, release: narrows ? 'single' : null };
  }
  return { ids: groupIds, release: null };
}

/**
 * Selection when a press on a motif ends without dragging.
 * @param {{ selectedIds: string[], hitId: string, instances: object[], release: 'single'|'toggle'|null }} input
 */
export function selectionOnMotifRelease({ selectedIds, hitId, instances, release }) {
  const groupIds = expandToGroups([hitId], instances);
  if (release === 'toggle') return selectedIds.filter((id) => !groupIds.includes(id));
  if (release === 'single') return groupIds;
  return selectedIds;
}

/**
 * Selection after a marquee: the hit motifs (expanded to their groups), added
 * to the existing selection when additive.
 * @param {{ selectedIds: string[], hitIds: string[], instances: object[], additive: boolean }} input
 */
export function selectionFromMarquee({ selectedIds, hitIds, instances, additive }) {
  const hits = expandToGroups(hitIds, instances);
  return additive ? unique([...selectedIds, ...hits]) : hits;
}

/** Selected motif ids from an editor selection (empty unless type is 'motifs'). */
export function selectedMotifIds(selection) {
  return selection?.type === 'motifs' && Array.isArray(selection.ids) ? selection.ids : [];
}

/** True when two selections are the same. */
export function sameSelection(a, b) {
  if (a === b) return true;
  if (!a || !b || a.type !== b.type) return false;
  if (a.type === 'motifs') return a.ids.length === b.ids.length && a.ids.every((id, i) => id === b.ids[i]);
  return a.id === b.id;
}

/**
 * Plain-language description of the selection for the canvas's live region.
 * @param {object|null} selection editor selection
 * @param {{ garment?: object|null, motifs?: object[], viewLabel?: string }} context
 */
export function describeSelection(selection, { garment = null, motifs = [], viewLabel = '' } = {}) {
  const suffix = viewLabel ? `, ${viewLabel} view` : '';
  switch (selection?.type) {
    case 'region': {
      const label = garment?.regions?.find((r) => r.id === selection.id)?.label ?? selection.id;
      return `${label} selected${suffix}. Press Shift+F10 for actions.`;
    }
    case 'border': {
      const label = garment?.borders?.find((b) => b.id === selection.id)?.label ?? selection.id;
      return `${label} border selected${suffix}. Press Shift+F10 for actions.`;
    }
    case 'motifs': {
      const ids = selection.ids ?? [];
      if (ids.length === 0) return `Nothing selected${suffix}.`;
      if (ids.length === 1) {
        const motif = motifs.find((m) => m.id === ids[0]);
        const state = motif?.locked ? ' (locked)' : '';
        return `${motif?.name ?? 'Motif'}${state} selected${suffix}. Arrow keys nudge, Shift+F10 for actions.`;
      }
      return `${ids.length} motifs selected${suffix}. Arrow keys nudge, Shift+F10 for actions.`;
    }
    case 'garment':
      return `${garment?.name ?? 'Garment'} selected${suffix}.`;
    default:
      return `Nothing selected${suffix}. Click a region, border or motif to select it.`;
  }
}
