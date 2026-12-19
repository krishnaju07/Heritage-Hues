/*
 * One live-editor render through the engine: the garment's base, overlay and
 * details canvases at a render scale (no motifs; Konva draws those), shaped
 * for the artwork layer. Shared by the canvas render and the idle warm-up.
 */
import { prepareGarmentAssets, renderEditorLayers } from '@/engine/garment';
import { normalizeEditorLayers } from './editorLayers.js';

/**
 * @param {{ project: object, garment: object, view: 'front'|'back', scale: number, resolvers: object,
 *           isCancelled?: () => boolean }} input
 *   isCancelled is asked once the assets are ready, before the (synchronous, costly) drawing
 * @returns {Promise<ReturnType<typeof normalizeEditorLayers> | null>} null when cancelled
 */
export async function renderEditorStack({ project, garment, view, scale, resolvers, isCancelled }) {
  const assets = await prepareGarmentAssets(project, garment, view, { scale, resolvers, includeMotifs: false });
  if (isCancelled?.()) return null;
  return normalizeEditorLayers(renderEditorLayers(project, garment, view, { scale, assets }), scale);
}
