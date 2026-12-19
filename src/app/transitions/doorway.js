/*
 * Geometry for the room-to-room transition (docs/DESIGN_SYSTEM.md "Brand mark &
 * transitions"): the next page is seen through a doorframe that grows until you
 * have walked through it. Pure functions of the viewport size and progress 0…1.
 */
import { DOOR_MARK } from '@/assets/brand/doorMark.js';

const OPENING_RATIO = DOOR_MARK.opening.width / DOOR_MARK.opening.height;
const POST_RATIO = 42 / DOOR_MARK.opening.width;

/** @typedef {{ x: number, y: number, width: number, height: number }} Rect */

/**
 * The doorway as first seen: centred, door-shaped, standing on the floor line
 * a little below centre.
 * @param {number} vw @param {number} vh
 * @returns {Rect}
 */
export function initialDoorway(vw, vh) {
  const height = Math.min(vh * 0.56, (Math.min(vw * 0.42, 460) / OPENING_RATIO));
  const width = height * OPENING_RATIO;
  return { x: (vw - width) / 2, y: vh * 0.58 - height / 2, width, height };
}

/** Scale at which the doorway (and its posts) has passed every viewport edge. */
export function finalScale(start, vw, vh) {
  const post = start.width * POST_RATIO;
  const sx = (vw + post * 4) / start.width;
  const sy = (vh + post * 4) / start.height;
  return Math.max(sx, sy) * 1.08;
}

/**
 * Doorway rect at progress p (0…1), scaled about the doorway centre with an
 * accelerating curve so the approach feels like walking forward.
 * @returns {Rect}
 */
export function doorwayAt(p, start, vw, vh) {
  const t = Math.min(1, Math.max(0, p));
  const scale = 1 + (finalScale(start, vw, vh) - 1) * t * t;
  const cx = start.x + start.width / 2;
  const cy = start.y + start.height / 2;
  const width = start.width * scale;
  const height = start.height * scale;
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}

/** CSS clip-path for the next page: everything outside the doorway is hidden. */
export function doorwayClip(rect, vw, vh) {
  const top = Math.max(0, rect.y);
  const left = Math.max(0, rect.x);
  const right = Math.max(0, vw - (rect.x + rect.width));
  const bottom = Math.max(0, vh - (rect.y + rect.height));
  return `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px)`;
}

/**
 * The frame as an SVG path: left post, lintel and right post around the
 * doorway, open at the threshold like the logo. Post thickness grows with it.
 */
export function framePath(rect) {
  const post = rect.width * POST_RATIO;
  const x0 = rect.x - post;
  const x1 = rect.x + rect.width + post;
  const y0 = rect.y - post;
  const y1 = rect.y + rect.height;
  const xi0 = rect.x;
  const xi1 = rect.x + rect.width;
  const yi = rect.y;
  const f = (n) => n.toFixed(1);
  return `M${f(x0)} ${f(y1)}V${f(y0)}H${f(x1)}V${f(y1)}H${f(xi1)}V${f(yi)}H${f(xi0)}V${f(y1)}Z`;
}
