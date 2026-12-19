/*
 * Region and print-layer operations. Pure and immutable: each returns a new
 * project, or the same project reference when the call changes nothing
 * (unknown region, invalid value, identical value).
 */
import { CAPS } from '@/constants';
import { lookupPrintPreset } from '../catalog.js';
import { createDefaultRegionStyle } from '../factories.js';
import { createContext } from '../internal/context.js';
import { isPlainObject, readOwn } from '../internal/fields.js';
import {
  normalizePrintLayer,
  normalizePrintLayers,
  normalizeRegionStyle,
} from '../normalize/region.js';
import { normalizeSource } from '../normalize/source.js';
import { appendLayer, duplicateLayer, moveLayer, removeLayer, updateLayer } from './layers.js';
import { editContext, garmentOf, hasRegion, mergePatch, setRegion } from './shared.js';

const PRINT_NESTED = ['scatter', 'radial', 'single'];

/** Apply `update(region)` to an existing region. */
function withRegion(project, regionId, update, ignoreIds = false) {
  if (!hasRegion(project, regionId)) return project;
  const next = update(project.regions[regionId]);
  return next ? setRegion(project, regionId, next, ignoreIds) : project;
}

/** Apply `update(prints)` to a region's print-layer list. */
function withPrints(project, regionId, update) {
  return withRegion(project, regionId, (region) => {
    const prints = update(region.prints);
    return prints === region.prints ? region : { ...region, prints };
  });
}

/**
 * Patch a region's own fields (visible, color, opacity). Print layers are
 * edited with the print-layer operations, so `patch.prints` is ignored.
 * @param {object} project
 * @param {string} regionId
 * @param {{ visible?: boolean, color?: string, opacity?: number }} patch
 */
export function updateRegion(project, regionId, patch) {
  if (!isPlainObject(patch)) return project;
  return withRegion(project, regionId, (region) => {
    const { prints: _ignored, ...fields } = patch;
    return normalizeRegionStyle({ ...region, ...fields, prints: undefined }, createContext(), {
      base: region,
    });
  });
}

/** Show or hide a region. */
export function setRegionVisible(project, regionId, visible) {
  return updateRegion(project, regionId, { visible: Boolean(visible) });
}

/** Restore a region to the garment's default design (the "original"). */
export function resetRegion(project, regionId) {
  const garment = garmentOf(project);
  if (!garment) return project;
  return withRegion(project, regionId, () => createDefaultRegionStyle(garment, regionId), true);
}

/**
 * Detached deep copy of a region style for the clipboard (not an edit).
 * @returns {object|null} RegionStyle
 */
export function copyRegionStyle(project, regionId) {
  return hasRegion(project, regionId) ? structuredClone(project.regions[regionId]) : null;
}

/** Copied or preset layers without their ids, so normalising issues fresh ones. */
const withoutIds = (layers) =>
  Array.isArray(layers)
    ? layers.map((layer) => (isPlainObject(layer) ? { ...layer, id: undefined } : layer))
    : [];

/**
 * Paste a copied RegionStyle onto a region. The style is re-validated and its
 * print layers receive fresh ids.
 */
export function pasteRegionStyle(project, regionId, style) {
  if (!isPlainObject(style)) return project;
  return withRegion(
    project,
    regionId,
    (region) =>
      normalizeRegionStyle(
        { ...style, prints: withoutIds(readOwn(style, 'prints')) },
        createContext({ strict: true }),
        { base: region },
      ),
    true,
  );
}

/**
 * Apply a print preset (id or preset object): region base colour + the
 * preset's print layers. Layer ids are always re-issued, so applying one
 * preset to several regions never repeats an id. Visibility and opacity are kept.
 */
export function applyPrintPreset(project, regionId, presetOrId) {
  const preset = typeof presetOrId === 'string' ? lookupPrintPreset(presetOrId) : presetOrId;
  if (!isPlainObject(preset)) return project;
  return withRegion(
    project,
    regionId,
    (region) => {
      const ctx = createContext({ strict: true });
      const prints = normalizePrintLayers(
        withoutIds(readOwn(preset, 'prints')),
        ctx,
        'preset.prints',
      );
      return normalizeRegionStyle({ color: readOwn(preset, 'color') }, ctx, {
        base: { ...region, prints },
      });
    },
    true,
  );
}

/**
 * Add a print layer on top of a region's stack (no-op at CAPS.printLayersPerRegion,
 * or when an explicit source is unknown).
 * @param {object} project
 * @param {string} regionId
 * @param {object} [partial] PrintLayer fields; pass `id` to know the new layer's id
 */
export function addPrintLayer(project, regionId, partial = {}) {
  if (!isPlainObject(partial)) return project;
  if (Object.hasOwn(partial, 'source') && !normalizeSource(partial.source)) return project;
  const layer = normalizePrintLayer(partial, editContext(project));
  return withPrints(project, regionId, (prints) =>
    appendLayer(prints, layer, CAPS.printLayersPerRegion),
  );
}

/**
 * Patch a print layer. Nested `scatter`, `radial` and `single` merge one level
 * deep; `colors` merges per slot (null clears a slot). Invalid values keep the
 * current value.
 */
export function updatePrintLayer(project, regionId, layerId, patch) {
  if (!isPlainObject(patch)) return project;
  const ctx = editContext(project);
  return withPrints(project, regionId, (prints) =>
    updateLayer(prints, layerId, (layer) =>
      normalizePrintLayer(mergePatch(layer, patch, PRINT_NESTED), ctx, { base: layer }),
    ),
  );
}

/** Remove a print layer. */
export function removePrintLayer(project, regionId, layerId) {
  return withPrints(project, regionId, (prints) => removeLayer(prints, layerId));
}

/** Duplicate a print layer directly above itself (respects the cap). */
export function duplicatePrintLayer(project, regionId, layerId, { newId } = {}) {
  return withPrints(project, regionId, (prints) =>
    duplicateLayer(prints, layerId, CAPS.printLayersPerRegion, newId),
  );
}

/** Move a print layer to `toIndex` within its region (0 = bottom). */
export function movePrintLayer(project, regionId, layerId, toIndex) {
  return withPrints(project, regionId, (prints) => moveLayer(prints, layerId, toIndex));
}
