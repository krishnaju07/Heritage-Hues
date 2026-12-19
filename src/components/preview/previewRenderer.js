/*
 * Renders project previews through the engine (the same renderer as the
 * studio and every export), one at a time so a grid of cards never stalls the
 * page, and caches the results as object URLs keyed by project id, its
 * updatedAt, the view, the pixel width and the stage shown.
 */
import { getGarment } from '@/assets/garments';
import { ARTBOARD } from '@/constants';
import { canvasToBlob } from '@/engine/export';
import { prepareGarmentAssets, renderGarment } from '@/engine/garment';
import { AppError } from '@/utils';

const CACHE_LIMIT = 80;
/** @type {Map<string, string>} key → object URL (insertion order = LRU order) */
const cache = new Map();
/** @type {Map<string, Promise<string>>} */
const inflight = new Map();
let chain = Promise.resolve();

/**
 * Cache key for a project preview. The stage is part of it, because a preview
 * can show a design on a theme stage (previewStage.js) as well as its own.
 * @param {{ id: string, updatedAt: string, stage?: { background?: string, color?: string|null } }} project
 * @param {'front'|'back'} view
 * @param {number} pixelWidth
 */
export function previewKey(project, view, pixelWidth) {
  const stage = `${project?.stage?.background ?? ''}${project?.stage?.color ? `:${project.stage.color}` : ''}`;
  return `${project?.id ?? 'unsaved'}|${project?.updatedAt ?? ''}|${view}|${Math.round(pixelWidth)}|${stage}`;
}

/** Cached preview URL, refreshed as most recently used; null when not rendered yet. */
export function peekPreview(key) {
  const url = cache.get(key);
  if (!url) return null;
  cache.delete(key);
  cache.set(key, url);
  return url;
}

function remember(key, url) {
  cache.set(key, url);
  while (cache.size > CACHE_LIMIT) {
    const [oldKey, oldUrl] = cache.entries().next().value;
    cache.delete(oldKey);
    URL.revokeObjectURL(oldUrl);
  }
}

async function renderNow(project, view, pixelWidth, resolvers) {
  const garment = getGarment(project?.garmentId);
  if (!garment) throw new AppError('preview/unknown-garment', 'This design uses a garment that is not available.');
  const scale = Math.max(0.05, pixelWidth / ARTBOARD.width);
  const assets = await prepareGarmentAssets(project, garment, view, { scale, resolvers });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(ARTBOARD.width * scale);
  canvas.height = Math.round(ARTBOARD.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new AppError('preview/no-canvas', 'Previews cannot be drawn in this browser.');
  renderGarment(ctx, { project, garment, viewId: view, scale, assets });
  const blob = await canvasToBlob(canvas, 'image/webp', 0.9);
  return URL.createObjectURL(blob);
}

/**
 * Preview image URL for a project view at a pixel width. Concurrent requests
 * for the same key share one render; renders run one after another.
 * @param {object} project
 * @param {'front'|'back'} view
 * @param {number} pixelWidth
 * @param {object} resolvers engine resolvers (uploads)
 * @returns {Promise<string>} object URL
 */
export function renderProjectPreview(project, view, pixelWidth, resolvers) {
  const key = previewKey(project, view, pixelWidth);
  const hit = peekPreview(key);
  if (hit) return Promise.resolve(hit);
  if (inflight.has(key)) return inflight.get(key);
  const job = chain
    .catch(() => undefined)
    .then(() => renderNow(project, view, pixelWidth, resolvers))
    .then((url) => {
      remember(key, url);
      return url;
    })
    .finally(() => inflight.delete(key));
  chain = job.catch(() => undefined);
  inflight.set(key, job);
  return job;
}
