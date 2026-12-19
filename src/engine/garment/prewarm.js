/*
 * prewarm: fill the caches a live editor render at a scale needs (decoded images, fold field,
 * coverage, cast shadow, region and border pieces, overlays, details) cooperatively in idle time,
 * so the first renderEditorLayers after a zoom past a new resolution is a warm render instead of a
 * 300–1500 ms hitch.
 */
import { throwIfAborted } from '@/engine/cooperative.js';
import { releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { createResolvers } from '@/engine/motif';
import { prepareGarmentAssets } from './assets.js';
import { MAX_CACHED_SCALE, renderEditorLayersAsync } from './render.js';
import { isWarm, markWarm, warmKey } from './warmth.js';

/** Main-thread slice of an idle prewarm, ms (small, so it never delays input noticeably). */
export const PREWARM_BUDGET_MS = 12;

const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Warm the editor caches for one view at one scale.
 * @param {object} project
 * @param {object} garment GarmentDef
 * @param {'front'|'back'} viewId
 * @param {{ scale: number, resolvers?: object, assets?: object, signal?: AbortSignal, budgetMs?: number,
 *           layers?: object, transparent?: boolean }} options
 *        assets: already prepared images for this scale (skips decoding); signal: abort (rejects with
 *        AppError 'export/aborted'); budgetMs: work per main-thread slice
 * @returns {Promise<{ warmed: boolean, reason?: 'already-warm'|'uncached-scale', ms: number }>}
 */
export async function prewarm(project, garment, viewId, { scale, resolvers, assets, signal, budgetMs = PREWARM_BUDGET_MS, layers, transparent = false } = {}) {
  const started = clock();
  const s = Number(scale);
  // Above MAX_CACHED_SCALE nothing is kept, so there is nothing to warm.
  if (!(s > 0) || s > MAX_CACHED_SCALE) return { warmed: false, reason: 'uncached-scale', ms: 0 };
  throwIfAborted(signal);
  const prepared =
    assets ?? (await prepareGarmentAssets(project, garment, viewId, { scale: s, resolvers: resolvers ?? createResolvers(), includeMotifs: false }));
  throwIfAborted(signal);
  const key = warmKey(project, garment, viewId, { scale: s, assets: prepared, layers, transparent });
  if (isWarm(key)) return { warmed: false, reason: 'already-warm', ms: clock() - started };
  const stack = await renderEditorLayersAsync(project, garment, viewId, { scale: s, assets: prepared, layers, transparent }, { signal, budgetMs });
  // The base canvas is built per call (not cached): only the caches behind it were the point.
  releaseCanvas(stack.base);
  markWarm(key);
  return { warmed: true, ms: clock() - started };
}
