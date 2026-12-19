/*
 * One complete engine render of a garment view into a fresh canvas — the
 * same pipeline as exports — used by compare mode (the original design) and
 * the detail loupe (a sharper copy of the current design).
 */
import { ARTBOARD } from '@/constants';
import { prepareGarmentAssets, renderGarment } from '@/engine/garment';
import { AppError } from '@/utils';

/**
 * @param {{ project: object, garment: object, view: 'front'|'back', scale: number, resolvers: object }} input
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function renderFullGarment({ project, garment, view, scale, resolvers }) {
  const assets = await prepareGarmentAssets(project, garment, view, { scale, resolvers, includeMotifs: true });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(ARTBOARD.width * scale);
  canvas.height = Math.round(ARTBOARD.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new AppError('canvas/no-context', 'This browser could not draw the garment.');
  renderGarment(ctx, { project, garment, viewId: view, scale, assets });
  return canvas;
}
