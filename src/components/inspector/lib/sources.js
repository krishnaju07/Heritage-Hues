/*
 * What a Source offers the inspector: a display name and the colour slots it
 * can be recoloured through. Library motifs expose the slots their shapes
 * actually paint; raster uploads expose one tint; vector uploads expose one
 * slot per distinct colour found in the file (up to the four slots).
 */
import { COLOR_SLOTS } from '@/constants';

export const SLOT_LABELS = Object.freeze({
  primary: 'Primary',
  secondary: 'Secondary',
  accent: 'Accent',
  ink: 'Ink',
});

/**
 * Slots painted by a library motif, in COLOR_SLOTS order.
 * @param {{ shapes?: Array<{ fill?: string, stroke?: string }> } | null} motif
 * @returns {string[]}
 */
export function getMotifSlots(motif) {
  if (!motif?.shapes) return [];
  const used = new Set();
  for (const shape of motif.shapes) {
    if (COLOR_SLOTS.includes(shape.fill)) used.add(shape.fill);
    if (COLOR_SLOTS.includes(shape.stroke)) used.add(shape.stroke);
  }
  return COLOR_SLOTS.filter((slot) => used.has(slot));
}

/**
 * @typedef {object} SlotSpec
 * @property {string} slot          'primary' | 'secondary' | 'accent' | 'ink'
 * @property {string} label
 * @property {string|null} defaultColor   colour shown when the slot is not overridden (null = original pixels)
 */

/**
 * Recolour slots for a source.
 * @param {{ kind: 'motif', motifId: string } | { kind: 'asset', assetId: string } | null} source
 * @param {{ getMotif: (id: string) => any, getAsset: (id: string) => any }} lookups
 * @returns {SlotSpec[]}
 */
export function getSourceSlots(source, { getMotif, getAsset }) {
  if (source?.kind === 'motif') {
    const motif = getMotif(source.motifId);
    return getMotifSlots(motif).map((slot) => ({
      slot,
      label: SLOT_LABELS[slot],
      defaultColor: motif.defaultColors?.[slot] ?? null,
    }));
  }
  if (source?.kind === 'asset') {
    const asset = getAsset(source.assetId);
    if (!asset) return [];
    if (asset.kind === 'raster') return [{ slot: 'primary', label: 'Tint', defaultColor: null }];
    const found = Array.isArray(asset.colors) ? asset.colors.slice(0, COLOR_SLOTS.length) : [];
    return found.map((color, index) => ({
      slot: COLOR_SLOTS[index],
      label: `Colour ${index + 1}`,
      defaultColor: color,
    }));
  }
  return [];
}

/**
 * Human name for a source ("Eight-point star", "Upload · temple.png").
 * @param {object|null} source
 * @param {{ getMotif: (id: string) => any, getAsset: (id: string) => any }} lookups
 */
export function getSourceName(source, { getMotif, getAsset }) {
  if (source?.kind === 'motif') return getMotif(source.motifId)?.name ?? 'Missing motif';
  if (source?.kind === 'asset') return getAsset(source.assetId)?.name ?? 'Missing upload';
  return 'No artwork';
}

/** Stable comparison key for two sources. */
export function sameSource(a, b) {
  if (!a || !b || a.kind !== b.kind) return false;
  return a.kind === 'motif' ? a.motifId === b.motifId : a.assetId === b.assetId;
}

/**
 * Width/height patch for a motif instance resize, honouring an aspect lock.
 * @param {{ width: number, height: number }} instance
 * @param {'width'|'height'} dimension
 * @param {number} value
 * @param {boolean} keepRatio
 * @param {{ min: number, max: number }} limit
 * @returns {{ width: number, height: number }}
 */
export function resizeInstance(instance, dimension, value, keepRatio, limit) {
  const clampSize = (v) => Math.round(Math.min(limit.max, Math.max(limit.min, v)) * 100) / 100;
  const next = clampSize(value);
  if (!keepRatio || instance.width <= 0 || instance.height <= 0) {
    return dimension === 'width' ? { width: next, height: instance.height } : { width: instance.width, height: next };
  }
  const ratio = instance.width / instance.height;
  if (dimension === 'width') {
    const height = clampSize(next / ratio);
    return { width: clampSize(height * ratio), height };
  }
  const width = clampSize(next * ratio);
  return { width, height: clampSize(width / ratio) };
}
