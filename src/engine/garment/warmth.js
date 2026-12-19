/*
 * Which editor renders are warm: (garment view, scale, document inputs, decoded images) combinations
 * whose caches a renderEditorLayers call or a prewarm has just filled. prewarm() skips those, so the
 * canvas can call it freely on idle.
 */
import { createLru } from '@/engine/fabric/lru.js';
import { normalizeLayers } from './layers.js';
import { objectId } from './pieceCache.js';

const warm = createLru({ max: 16 });

/**
 * Key of everything an editor render's caches depend on. Project parts are immutable store objects,
 * so identity is a safe signature; images are the decoded bitmaps the render would draw.
 */
export function warmKey(project, garment, viewId, { scale, assets, layers, transparent = false }) {
  const flags = normalizeLayers(layers);
  const images = [...(assets?.images?.values() ?? [])].map(objectId).sort((a, b) => a - b).join(',');
  return [
    objectId(garment),
    viewId,
    Number(scale),
    transparent ? 1 : 0,
    Object.values(flags).map((on) => (on ? 1 : 0)).join(''),
    objectId(project?.regions),
    objectId(project?.borders),
    objectId(project?.realism),
    objectId(project?.fabric),
    objectId(project?.stage),
    images,
  ].join('|');
}

export function markWarm(key) {
  warm.set(key, true);
}

export function isWarm(key) {
  return warm.has(key);
}

/** Forget every warm mark (tests, after clearing the render caches). */
export function clearWarmth() {
  warm.clear();
}
