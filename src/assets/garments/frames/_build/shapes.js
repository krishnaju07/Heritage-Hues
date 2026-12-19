/*
 * Outlines for keepsake frames: rectangles (optionally with rounded corners)
 * and a pointed arch window, kept as segment lists so one outline can be
 * written both ways round. Regions and silhouettes run clockwise on screen
 * (the winding every garment ring uses); border rings run counter-clockwise,
 * so a band with side 'left' lies inside the outline.
 *
 * Every outline starts at its top centre: periodic border runs start there,
 * so motifs fall symmetrically about the frame's vertical axis.
 */
import { formatPoint as pt } from '../../_build/pathData.js';

/** Control-point distance that makes a cubic Bézier a close quarter circle. */
const KAPPA = 0.5523;

/** @typedef {[number, number]} Point */
/** @typedef {{ to: Point, c1?: Point, c2?: Point }} Segment */
/** @typedef {{ start: Point, segments: Segment[] }} Outline */
/** @typedef {{ x: number, y: number, width: number, height: number }} Rect */

/**
 * Rectangle outline, clockwise from the top centre. `radius` rounds the corners
 * (clamped to half the short side).
 * @param {Rect} rect
 * @param {number} [radius]
 * @returns {Outline}
 */
export function rectOutline({ x, y, width, height }, radius = 0) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const k = r * KAPPA;
  const right = x + width;
  const bottom = y + height;
  const cx = x + width / 2;
  const corner = (to, c1, c2) => (r > 0 ? [{ c1, c2, to }] : []);
  const segments = [
    { to: [right - r, y] },
    ...corner([right, y + r], [right - r + k, y], [right, y + r - k]),
    { to: [right, bottom - r] },
    ...corner([right - r, bottom], [right, bottom - r + k], [right - r + k, bottom]),
    { to: [x + r, bottom] },
    ...corner([x, bottom - r], [x + r - k, bottom], [x, bottom - r + k]),
    { to: [x, y + r] },
    ...corner([x + r, y], [x, y + r - k], [x + r - k, y]),
    { to: [cx, y] },
  ];
  return { start: [cx, y], segments };
}

/**
 * Pointed (mihrab) arch window, clockwise from the apex: straight jambs rise
 * from the sill to the springing line, then two curves meet in a soft point.
 * @param {Rect} rect      the window's bounding box (apex on its top edge)
 * @param {number} rise    height of the arch above the springing line
 * @returns {Outline}
 */
export function archOutline({ x, y, width, height }, rise) {
  const half = width / 2;
  const cx = x + half;
  const right = x + width;
  const bottom = y + height;
  const spring = y + rise;
  // Leave the jambs vertically and arrive at the apex at a gentle angle: a soft point.
  const lift = rise * 0.56;
  const reach = half * 0.42;
  const drop = rise * 0.2;
  return {
    start: [cx, y],
    segments: [
      { c1: [cx + reach, y + drop], c2: [right, spring - lift], to: [right, spring] },
      { to: [right, bottom] },
      { to: [x, bottom] },
      { to: [x, spring] },
      { c1: [x, spring - lift], c2: [cx - reach, y + drop], to: [cx, y] },
    ],
  };
}

/**
 * The same outline travelled the other way round (same start point).
 * @param {Outline} outline
 * @returns {Outline}
 */
export function reverseOutline({ start, segments }) {
  const points = [start, ...segments.map((s) => s.to)];
  const reversed = [];
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const s = segments[i];
    const to = points[i];
    reversed.push(s.c1 ? { c1: s.c2, c2: s.c1, to } : { to });
  }
  return { start: points[points.length - 1], segments: reversed };
}

/**
 * Closed path data of an outline (absolute M, L, C, Z; one decimal, like every garment path).
 * @param {Outline} outline
 * @returns {string}
 */
export function outlinePath({ start, segments }) {
  const commands = [`M ${pt(...start)}`];
  for (const s of segments) {
    commands.push(s.c1 ? `C ${pt(...s.c1)} ${pt(...s.c2)} ${pt(...s.to)}` : `L ${pt(...s.to)}`);
  }
  return `${commands.join(' ')} Z`;
}

/**
 * A rectangle moved in from each side.
 * @param {Rect} rect
 * @param {{ top: number, right: number, bottom: number, left: number }} margins
 * @returns {Rect}
 */
export function insetRect({ x, y, width, height }, { top, right, bottom, left }) {
  return { x: x + left, y: y + top, width: width - left - right, height: height - top - bottom };
}
