/*
 * Print layer names. A layer's optional `name` is the person's own label; when
 * it is empty the row shows the artwork's name, so a layer still reads well
 * after its artwork changes. Renaming back to the artwork name (or clearing
 * the field) drops the custom name again.
 */
import { LAYER_NAME_LENGTH } from '@/model';
import { sanitizeText } from '@/utils';

/** Longest custom print layer name: the model's PrintLayer.name cap. */
export { LAYER_NAME_LENGTH };

/**
 * Name to show for a layer.
 * @param {{ name?: string }} layer
 * @param {string} artworkName   name of the layer's artwork, the fallback
 * @returns {string}
 */
export function layerDisplayName(layer, artworkName) {
  const own = typeof layer?.name === 'string' ? layer.name.trim() : '';
  return own || artworkName;
}

/**
 * Patch for a rename, or null when the stored name would not change.
 * @param {{ name?: string }} layer
 * @param {unknown} raw            what was typed
 * @param {string} artworkName
 * @returns {{ name: string } | null}
 */
export function renameLayerPatch(layer, raw, artworkName) {
  const clean = sanitizeText(raw, LAYER_NAME_LENGTH);
  const next = clean === artworkName ? '' : clean;
  const current = typeof layer?.name === 'string' ? layer.name : '';
  return next === current ? null : { name: next };
}
