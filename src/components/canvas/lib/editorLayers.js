/*
 * Shapes the engine's renderEditorLayers() result for Konva. The engine may
 * return the overlay as one canvas or split into { shade, light, texture }
 * (docs/ARCHITECTURE.md §8.7); the canvas draws whichever it gets, in order,
 * with the matching blend mode, between the motif nodes and the details.
 */

/** Blend for each overlay part, in draw order. */
export const OVERLAY_PARTS = Object.freeze([
  { key: 'shade', blend: 'multiply' },
  { key: 'light', blend: 'screen' },
  { key: 'texture', blend: 'soft-light' },
]);

const isDrawable = (value) =>
  !!value && typeof value === 'object' && typeof value.width === 'number' && typeof value.height === 'number';

/**
 * @param {{ base?: object, overlay?: object, details?: object } | null | undefined} result
 * @param {number} scale the scale the layers were rendered at
 * @returns {{ base: object|null, overlay: object|null, overlayBlend: string,
 *            parts: Array<{ key: string, blend: string, image: object }>, details: object|null, scale: number }}
 */
export function normalizeEditorLayers(result, scale) {
  const overlay = result?.overlay ?? null;
  const single = isDrawable(overlay) ? overlay : null;
  const parts =
    single || !overlay
      ? []
      : OVERLAY_PARTS.filter(({ key }) => isDrawable(overlay[key])).map(({ key, blend }) => ({ key, blend, image: overlay[key] }));
  return {
    base: isDrawable(result?.base) ? result.base : null,
    overlay: single,
    overlayBlend: typeof result?.overlayBlend === 'string' ? result.overlayBlend : 'source-over',
    parts,
    details: isDrawable(result?.details) ? result.details : null,
    scale,
  };
}
