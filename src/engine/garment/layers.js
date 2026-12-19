/*
 * Layer flags of renderGarment and the overlay compositing contract shared
 * with the Konva editor stack (ARCHITECTURE §8.7, §14).
 */

/** Every renderGarment layer flag, in composite order. */
export const LAYER_KEYS = Object.freeze(['stage', 'shadow', 'base', 'prints', 'borders', 'motifs', 'shading', 'texture', 'details']);

/** Overlay canvases and the globalCompositeOperation each one is drawn with, in order. */
export const OVERLAY_COMPOSITES = Object.freeze([
  Object.freeze({ name: 'shade', operation: 'multiply', flag: 'shading' }),
  Object.freeze({ name: 'light', operation: 'screen', flag: 'shading' }),
  Object.freeze({ name: 'texture', operation: 'soft-light', flag: 'texture' }),
]);

/**
 * All flags default to true; anything but `false` counts as on.
 * @param {Partial<Record<string, boolean>>} [layers]
 * @returns {Record<string, boolean>}
 */
export function normalizeLayers(layers) {
  const flags = {};
  for (const key of LAYER_KEYS) flags[key] = layers?.[key] !== false;
  return flags;
}
