/*
 * Small factories for garment view data plus `defineGarment`, which centres a
 * garment vertically on the artboard (front and back by the same offset, so
 * flipping views never jumps) and deep-freezes the result.
 *
 * Garments are drawn on one shared body form (see form.js) so prints and
 * borders keep the same physical scale on every garment; centring only moves
 * shorter garments (shirt, blazer) down into the middle of the plate.
 */
import { ARTBOARD } from '@/constants';
import { builtPathBounds, translatePath } from './path.js';

export const NO_WARP = Object.freeze({ type: 'none' });

/**
 * @param {string} id      region id (RegionMeta id)
 * @param {string} path    closed path data
 * @param {{ grain?: number, warp?: object, shade?: number }} [options]
 */
export function region(id, path, { grain = 0, warp = NO_WARP, shade = 0 } = {}) {
  return { id, path, grain, warp, shade };
}

/** Prints fan out from `apex` (skirts, kalis, capes). */
export const flare = (apex, spread) => ({ type: 'flare', apex, spread });
/** Prints follow pleats running at `angle` degrees, compressed by `amount`. */
export const drape = (angle, amount) => ({ type: 'drape', angle, amount });

/**
 * Border slot geometry: an open centre-line drawn in the direction of travel.
 * `side` is where the band sits relative to travel (left = visual left on screen).
 * @param {string} id
 * @param {string} path
 * @param {'left'|'center'|'right'} side
 * @param {string[]} clip region ids the band is clipped to
 */
export function band(id, path, side, clip) {
  return { id, path, side, clip };
}

export const valley = (path, strength = 0.5, width = 28) => ({
  path,
  kind: 'valley',
  strength,
  width,
});
export const ridge = (path, strength = 0.4, width = 28) => ({
  path,
  kind: 'ridge',
  strength,
  width,
});

export const button = (x, y, r = 7) => ({ kind: 'button', x, y, r });
export const line = (path) => ({ kind: 'line', path });
export const dart = (path) => ({ kind: 'dart', path });
export const pleat = (path) => ({ kind: 'pleat', path });
export const tie = (path) => ({ kind: 'tie', path });

function shiftView(view, dy) {
  const move = (d) => translatePath(d, 0, dy);
  return {
    silhouette: move(view.silhouette),
    regions: view.regions.map((r) => ({
      ...r,
      path: move(r.path),
      warp:
        r.warp.type === 'flare'
          ? { ...r.warp, apex: [r.warp.apex[0], r.warp.apex[1] + dy] }
          : r.warp,
    })),
    borders: view.borders.map((b) => ({ ...b, path: move(b.path) })),
    folds: view.folds.map((f) => ({ ...f, path: move(f.path) })),
    seams: view.seams.map(move),
    details: view.details.map((d) =>
      d.kind === 'button' ? { ...d, y: d.y + dy } : { ...d, path: move(d.path) },
    ),
  };
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}

/** Vertical offset that centres both views' silhouettes on the artboard. */
function centringOffset(views) {
  const boxes = [views.front, views.back].map((v) => builtPathBounds(v.silhouette));
  const top = Math.min(...boxes.map((b) => b.y));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return Math.round(ARTBOARD.height / 2 - (top + bottom) / 2);
}

/**
 * Finalise a garment definition: centre it vertically and freeze it.
 * @param {object} spec GarmentDef in form coordinates (docs/ARCHITECTURE.md §5)
 * @returns {Readonly<object>} GarmentDef
 */
export function defineGarment(spec) {
  const dy = centringOffset(spec.views);
  return deepFreeze({
    id: spec.id,
    name: spec.name,
    category: spec.category,
    description: spec.description,
    regions: spec.regions,
    borders: spec.borders,
    views: { front: shiftView(spec.views.front, dy), back: shiftView(spec.views.back, dy) },
    defaults: spec.defaults,
  });
}
