/*
 * Project thumbnails (ARCHITECTURE §10.3): the front view rendered by the
 * engine at scale 0.25 (300 × 375), stored as a WebP data URL, generated 4 s
 * after the last successful save. The renderer is injectable so tests (and
 * environments without canvas) do not need the engine.
 */
import { ARTBOARD } from '@/constants';
import { lookupGarment, removeMissingAssets } from '@/model';
import { AppError, isSafeImageDataUrl, reportError } from '@/utils';
import { thumbnailRepo } from '../storage/index.js';

export const THUMBNAIL_SCALE = 0.25;
export const THUMBNAIL_DELAY_MS = 4000;
const WEBP_QUALITY = 0.85;

async function canvasToDataUrl(canvas, type, quality) {
  if (typeof canvas.toDataURL === 'function') return canvas.toDataURL(type, quality);
  const blob = await canvas.convertToBlob({ type, quality });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** The engine is loaded on demand so the stores bundle stays free of rendering code. */
async function loadEngine() {
  const [garmentEngine, motifEngine, canvasEngine] = await Promise.all([
    import('@/engine/garment'),
    import('@/engine/motif'),
    import('@/engine/canvas'),
  ]);
  return {
    prepareGarmentAssets: garmentEngine.prepareGarmentAssets,
    renderGarment: garmentEngine.renderGarment,
    createResolvers: motifEngine.createResolvers,
    createCanvas: canvasEngine.createCanvas,
  };
}

/**
 * Render a project's front view as a thumbnail data URL. Stored designs can
 * outlive their uploads: layers and motifs drawing an upload that `getAsset`
 * no longer finds are left out quietly, and the rest of the design renders.
 * @param {object} project validated Project
 * @param {{ getAsset?: (id: string) => object|null, engine?: object }} [options]
 * @returns {Promise<string>} safe image data URL
 * @throws {AppError} thumbnail/unknown-garment | thumbnail/render-failed
 */
export async function renderThumbnail(project, { getAsset = () => null, engine } = {}) {
  const garment = lookupGarment(project?.garmentId);
  if (!garment)
    throw new AppError(
      'thumbnail/unknown-garment',
      'This design uses a garment that is no longer available.',
    );
  const { prepareGarmentAssets, renderGarment, createResolvers, createCanvas } =
    engine ?? (await loadEngine());
  const scale = THUMBNAIL_SCALE;
  const canvas = createCanvas(
    Math.round(ARTBOARD.width * scale),
    Math.round(ARTBOARD.height * scale),
  );
  const drawable = removeMissingAssets(project, (assetId) => Boolean(getAsset(assetId)));
  const resolvers = createResolvers({ getAsset });
  const assets = await prepareGarmentAssets(drawable, garment, 'front', { scale, resolvers });
  renderGarment(canvas.getContext('2d'), {
    project: drawable,
    garment,
    viewId: 'front',
    scale,
    assets,
  });
  const dataUrl = await canvasToDataUrl(canvas, 'image/webp', WEBP_QUALITY);
  if (!isSafeImageDataUrl(dataUrl))
    throw new AppError('thumbnail/render-failed', 'The preview image could not be made.');
  return dataUrl;
}

/**
 * Debounced thumbnail generator. Runs are serialised; the newest scheduled
 * project per id wins. Failures are reported (thumbnails are best-effort and
 * never block saving) and passed to `onError` when given.
 * @param {{ render?: Function, repo?: { save: Function }, delay?: number, getAsset?: Function, onError?: Function }} [options]
 */
export function createThumbnailer({
  render = renderThumbnail,
  repo = thumbnailRepo,
  delay = THUMBNAIL_DELAY_MS,
  getAsset,
  onError,
} = {}) {
  const queue = new Map();
  let timer = null;
  let chain = Promise.resolve();

  async function runOne(project) {
    try {
      const dataUrl = await render(project, { getAsset });
      await repo.save(project.id, dataUrl);
    } catch (error) {
      reportError(error, 'thumbnail');
      onError?.(error, project);
    }
  }

  function flush() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    const projects = [...queue.values()];
    queue.clear();
    chain = chain.then(() =>
      projects.reduce((p, project) => p.then(() => runOne(project)), Promise.resolve()),
    );
    return chain;
  }

  return {
    /** Queue a thumbnail for `project` after `delay` ms of quiet. */
    schedule(project) {
      if (!project?.id) return;
      queue.set(project.id, project);
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
    /** Drop queued work without rendering. */
    cancel() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      queue.clear();
    },
  };
}

/**
 * Generate thumbnails after successful saves of the project store.
 * @param {{ getState: Function, subscribe: Function }} store useProjectStore
 * @param {Parameters<typeof createThumbnailer>[0]} [options]
 * @returns {{ flush: () => Promise<void>, stop: () => Promise<void> }}
 */
export function startThumbnails(store, options) {
  const thumbnailer = createThumbnailer(options);
  const unsubscribe = store.subscribe((state, previous) => {
    const saved = state.save?.status === 'saved' && state.save.savedAt !== previous.save?.savedAt;
    if (saved && state.persisted) thumbnailer.schedule(state.persisted);
  });
  return {
    flush: thumbnailer.flush,
    /** Stop listening; a queued thumbnail is rendered now rather than dropped. */
    stop() {
      unsubscribe();
      return thumbnailer.flush();
    },
  };
}
