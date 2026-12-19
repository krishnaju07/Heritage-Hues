/*
 * Border-slot operations: band style, edge lines, decorative layers, presets.
 * Pure and immutable; the same project is returned for no-op calls.
 */
import { CAPS } from '@/constants';
import { lookupBorderPreset } from '../catalog.js';
import { createDefaultBorderStyle } from '../factories.js';
import { createContext } from '../internal/context.js';
import { isPlainObject, readOwn } from '../internal/fields.js';
import { normalizeBorderLayer, normalizeBorderStyle } from '../normalize/border.js';
import { normalizeSource } from '../normalize/source.js';
import { appendLayer, duplicateLayer, moveLayer, removeLayer, updateLayer } from './layers.js';
import { editContext, garmentOf, hasBorder, mergePatch, setBorder } from './shared.js';

const LINE_SIDES = ['outer', 'inner'];

function withBorder(project, slotId, update, ignoreIds = false) {
  if (!hasBorder(project, slotId)) return project;
  const next = update(project.borders[slotId]);
  return next ? setBorder(project, slotId, next, ignoreIds) : project;
}

function withLayers(project, slotId, update) {
  return withBorder(project, slotId, (border) => {
    const layers = update(border.layers);
    return layers === border.layers ? border : { ...border, layers };
  });
}

/** Merge a `lines` patch ({ outer?, inner? }) one level deep. */
function mergeLines(current, patch) {
  if (!isPlainObject(patch)) return current;
  const next = { ...current };
  for (const side of LINE_SIDES) {
    const sidePatch = readOwn(patch, side);
    if (isPlainObject(sidePatch)) next[side] = { ...current[side], ...sidePatch };
  }
  return next;
}

/**
 * Patch a border's band fields (visible, width, background — null for
 * transparent —, opacity, lines.{outer,inner}). Layers have their own operations.
 */
export function updateBorder(project, slotId, patch) {
  if (!isPlainObject(patch)) return project;
  return withBorder(project, slotId, (border) => {
    const { layers: _ignored, ...fields } = patch;
    const merged = {
      ...border,
      ...fields,
      lines: mergeLines(border.lines, readOwn(patch, 'lines')),
      layers: undefined,
    };
    return normalizeBorderStyle(merged, createContext(), { base: border });
  });
}

/** Show or hide a border slot. */
export function setBorderVisible(project, slotId, visible) {
  return updateBorder(project, slotId, { visible: Boolean(visible) });
}

/** Patch one edge line ('outer' | 'inner') of a border. */
export function updateBorderLine(project, slotId, side, patch) {
  if (!LINE_SIDES.includes(side) || !isPlainObject(patch)) return project;
  return updateBorder(project, slotId, { lines: { [side]: patch } });
}

/** Restore a border slot to the garment's default design. */
export function resetBorder(project, slotId) {
  const garment = garmentOf(project);
  if (!garment) return project;
  return withBorder(project, slotId, () => createDefaultBorderStyle(garment, slotId), true);
}

/** Detached deep copy of a border style for the clipboard (not an edit). */
export function copyBorderStyle(project, slotId) {
  return hasBorder(project, slotId) ? structuredClone(project.borders[slotId]) : null;
}

/** Re-validate a style-shaped object into a BorderStyle with fresh layer ids. */
function freshBorderStyle(style, base, overrides = {}) {
  const copied = readOwn(style, 'layers');
  const layers = Array.isArray(copied)
    ? copied.map((layer) => (isPlainObject(layer) ? { ...layer, id: undefined } : layer))
    : [];
  return normalizeBorderStyle({ ...style, ...overrides, layers }, createContext({ strict: true }), {
    base,
  });
}

/** Paste a copied BorderStyle onto a slot (fresh layer ids). */
export function pasteBorderStyle(project, slotId, style) {
  if (!isPlainObject(style)) return project;
  return withBorder(project, slotId, (border) => freshBorderStyle(style, border), true);
}

/**
 * Apply a border preset (id or preset object) to a slot: the preset's complete
 * style, made visible, with `presetId` recorded.
 */
export function applyBorderPreset(project, slotId, presetOrId) {
  const preset = typeof presetOrId === 'string' ? lookupBorderPreset(presetOrId) : presetOrId;
  if (!isPlainObject(preset) || !isPlainObject(readOwn(preset, 'style'))) return project;
  const presetId = readOwn(preset, 'id');
  return withBorder(
    project,
    slotId,
    (border) =>
      freshBorderStyle(readOwn(preset, 'style'), border, {
        visible: true,
        presetId: presetId ?? null,
      }),
    true,
  );
}

/** Add a decorative layer on top of a border (no-op at CAPS.borderLayers or unknown source). */
export function addBorderLayer(project, slotId, partial = {}) {
  if (!isPlainObject(partial)) return project;
  if (Object.hasOwn(partial, 'source') && !normalizeSource(partial.source)) return project;
  const layer = normalizeBorderLayer(partial, editContext(project));
  return withLayers(project, slotId, (layers) => appendLayer(layers, layer, CAPS.borderLayers));
}

/** Patch a border layer (`colors` merges per slot; invalid values keep the current value). */
export function updateBorderLayer(project, slotId, layerId, patch) {
  if (!isPlainObject(patch)) return project;
  const ctx = editContext(project);
  return withLayers(project, slotId, (layers) =>
    updateLayer(layers, layerId, (layer) =>
      normalizeBorderLayer(mergePatch(layer, patch), ctx, { base: layer }),
    ),
  );
}

/** Remove a border layer. */
export function removeBorderLayer(project, slotId, layerId) {
  return withLayers(project, slotId, (layers) => removeLayer(layers, layerId));
}

/** Duplicate a border layer directly above itself (respects the cap). */
export function duplicateBorderLayer(project, slotId, layerId, { newId } = {}) {
  return withLayers(project, slotId, (layers) =>
    duplicateLayer(layers, layerId, CAPS.borderLayers, newId),
  );
}

/** Move a border layer to `toIndex` (0 = drawn first). */
export function moveBorderLayer(project, slotId, layerId, toIndex) {
  return withLayers(project, slotId, (layers) => moveLayer(layers, layerId, toIndex));
}
