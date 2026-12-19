/*
 * Path builder for garment artwork.
 *
 * Garments are authored as edges: lists of anchor points that a smooth cubic
 * Bézier spline passes through. Edges are chained into open paths (borders,
 * seams, folds) or closed rings (regions, silhouettes). Every curve comes from
 * the same deterministic spline rule, so an edge reused by a region, a border
 * centre-line and the silhouette produces the identical curve: fills, bands and
 * outlines line up exactly.
 *
 * Anchor: [x, y] or [x, y, tangent] where tangent is the direction of travel in
 * degrees (0 = +x, 90 = +y, screen coordinates with y down). Without a tangent,
 * interior anchors take the bisector of their neighbouring chords and end
 * anchors mirror their neighbour's tangent across the end chord (a natural,
 * parabola-like end). Consecutive edges meet at a corner unless their shared
 * anchor carries the same explicit tangent.
 *
 * Symmetric pieces are authored as the screen-left half and mirrored about the
 * artboard centre line with `mirror`, which also reverses the travel direction
 * so rings keep their winding and border bands keep their side.
 */
import { AXIS_X, formatPoint as pt } from './pathData.js';

/** @typedef {[number, number] | [number, number, number]} Anchor */
/** @typedef {ReadonlyArray<Anchor>} Edge */

export { AXIS_X };

const TENSION = 1 / 3;
const JOIN_TOLERANCE = 0.75;

const unit = (x, y) => {
  const length = Math.hypot(x, y);
  return length > 1e-9 ? [x / length, y / length] : [0, 0];
};
const fromDegrees = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
const toDegrees = (v) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
const hasTangent = (p) => p.length > 2 && Number.isFinite(p[2]);
const chord = (a, b) => unit(b[0] - a[0], b[1] - a[1]);
/** Reflect tangent t across chord direction d: the natural end tangent. */
const reflect = (t, d) => {
  const dot = t[0] * d[0] + t[1] * d[1];
  return unit(2 * dot * d[0] - t[0], 2 * dot * d[1] - t[1]);
};

function assertEdge(points) {
  if (!Array.isArray(points) || points.length < 2) {
    throw new Error('garment path: an edge needs at least two anchors');
  }
  for (const p of points) {
    if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
      throw new Error(`garment path: invalid anchor ${JSON.stringify(p)}`);
    }
  }
}

/** Unit tangents for every anchor of an edge (see the rules at the top of this file). */
function tangentsOf(points) {
  const n = points.length;
  const t = points.map((p) => (hasTangent(p) ? fromDegrees(p[2]) : null));
  for (let i = 1; i < n - 1; i += 1) {
    if (t[i]) continue;
    const a = chord(points[i - 1], points[i]);
    const b = chord(points[i], points[i + 1]);
    const bisector = unit(a[0] + b[0], a[1] + b[1]);
    t[i] = bisector[0] === 0 && bisector[1] === 0 ? b : bisector;
  }
  const first = chord(points[0], points[1]);
  const last = chord(points[n - 2], points[n - 1]);
  if (n === 2) {
    if (!t[0] && !t[1]) {
      t[0] = first;
      t[1] = first;
    } else if (!t[0]) t[0] = reflect(t[1], first);
    else if (!t[1]) t[1] = reflect(t[0], first);
  } else {
    if (!t[0]) t[0] = reflect(t[1], first);
    if (!t[n - 1]) t[n - 1] = reflect(t[n - 2], last);
  }
  return t;
}

const ANCHOR_TEXT = /^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)(?:\s*@\s*(-?\d+(?:\.\d+)?))?$/;

/**
 * Edge from compact anchor text, the way garments are authored:
 * `edge('600 176 @180, 570 171, 538 122')` — "x y" pairs separated by commas,
 * with an optional "@tangent" in degrees.
 * @param {string} text
 * @returns {Anchor[]}
 */
export function edge(text) {
  const anchors = String(text)
    .split(',')
    .map((chunk) => {
      const match = ANCHOR_TEXT.exec(chunk.trim());
      if (!match) throw new Error(`garment path: cannot read anchor "${chunk.trim()}"`);
      const [, x, y, tangent] = match;
      return tangent === undefined
        ? [Number(x), Number(y)]
        : [Number(x), Number(y), Number(tangent)];
    });
  assertEdge(anchors);
  return anchors;
}

/**
 * Same edge with every anchor's tangent made explicit, so any slice of it
 * reproduces exactly the same curve as the whole.
 * @param {Edge} points
 * @returns {Anchor[]}
 */
export function withTangents(points) {
  assertEdge(points);
  const t = tangentsOf(points);
  return points.map((p, i) => [p[0], p[1], toDegrees(t[i])]);
}

/**
 * Part of an edge between two anchor indices (inclusive), keeping its exact curve.
 * When `from > to` the part is returned reversed.
 * @param {Edge} points
 * @param {number} from
 * @param {number} to
 */
export function part(points, from, to = points.length - 1) {
  const full = withTangents(points);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  if (lo < 0 || hi >= full.length || lo === hi) {
    throw new Error(
      `garment path: part(${from}, ${to}) is outside an edge of ${full.length} anchors`,
    );
  }
  const slice = full.slice(lo, hi + 1);
  return from > to ? reverse(slice) : slice;
}

/** Reverse the direction of travel of an edge. */
export function reverse(points) {
  return [...points]
    .reverse()
    .map((p) => (hasTangent(p) ? [p[0], p[1], p[2] + 180] : [p[0], p[1]]));
}

/**
 * Mirror an edge about the vertical line x = axis and reverse it, so a mirrored
 * ring keeps its winding and a mirrored border keeps its band on the same side.
 * @param {Edge} points
 * @param {number} [axis]
 */
export function mirror(points, axis = AXIS_X) {
  return [...points]
    .reverse()
    .map((p) => (hasTangent(p) ? [2 * axis - p[0], p[1], -p[2]] : [2 * axis - p[0], p[1]]));
}

/** Mirror a list of edges that runs down the left half: returns the right half's edges in ring order. */
export function mirrorEdges(edges, axis = AXIS_X) {
  return [...edges].reverse().map((e) => mirror(e, axis));
}

/**
 * Half edge that ends on the axis, completed with its mirror image into one edge
 * (the axis anchor becomes an interior anchor, so the join is smooth).
 * @param {Edge} half
 */
export function symmetric(half, axis = AXIS_X) {
  const end = half[half.length - 1];
  if (Math.abs(end[0] - axis) > 1e-6) {
    throw new Error(`garment path: symmetric() half must end on the axis, got x=${end[0]}`);
  }
  return [...half, ...mirror(half, axis).slice(1)];
}

/**
 * Edge running parallel to another at `distance` (positive = left of travel,
 * matching the engine's offset convention). Anchors move along their normals and
 * keep their tangents: a close approximation for smooth stitch lines and trims.
 * @param {Edge} points
 * @param {number} distance
 */
export function offsetEdge(points, distance) {
  return withTangents(points).map(([x, y, deg]) => {
    const r = (deg * Math.PI) / 180;
    return [x + Math.sin(r) * distance, y - Math.cos(r) * distance, deg];
  });
}

/** Translate an edge. */
export function shift(points, dx, dy) {
  return points.map((p) => (hasTangent(p) ? [p[0] + dx, p[1] + dy, p[2]] : [p[0] + dx, p[1] + dy]));
}


/** Path commands for one edge, without the initial move. */
function segmentsOf(points) {
  const t = tangentsOf(points);
  const explicit = points.some(hasTangent);
  if (points.length === 2 && !explicit) return [`L ${pt(points[1][0], points[1][1])}`];
  const out = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const k = Math.hypot(b[0] - a[0], b[1] - a[1]) * TENSION;
    out.push(
      `C ${pt(a[0] + t[i][0] * k, a[1] + t[i][1] * k)} ${pt(b[0] - t[i + 1][0] * k, b[1] - t[i + 1][1] * k)} ${pt(b[0], b[1])}`,
    );
  }
  return out;
}

function chain(edges, label) {
  if (!edges.length) throw new Error(`garment path: ${label} needs at least one edge`);
  edges.forEach(assertEdge);
  const commands = [`M ${pt(edges[0][0][0], edges[0][0][1])}`];
  let end = edges[0][0];
  for (const e of edges) {
    const start = e[0];
    if (Math.hypot(start[0] - end[0], start[1] - end[1]) > JOIN_TOLERANCE) {
      throw new Error(
        `garment path: ${label} edges do not meet: (${fmt(end[0])}, ${fmt(end[1])}) → (${fmt(start[0])}, ${fmt(start[1])})`,
      );
    }
    commands.push(...segmentsOf(e));
    end = e[e.length - 1];
  }
  return commands;
}

/** Twice the signed area of the anchor polygon; positive = clockwise on screen (y down). */
function windingOf(edges) {
  const pts = edges.flatMap((e) => e.slice(0, -1));
  let sum = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum;
}

/**
 * Open path through consecutive edges (each starts where the previous ended).
 * @param {...Edge} edges
 * @returns {string} path data
 */
export function openPath(...edges) {
  return chain(edges, 'openPath').join(' ');
}

/**
 * Closed ring through consecutive edges. A gap between the last and the first
 * anchor is closed with a straight line. Rings are normalised to clockwise
 * winding so compound shapes never cancel each other under the nonzero rule.
 * @param {...Edge} edges
 * @returns {string} path data
 */
export function closedPath(...edges) {
  const ordered = windingOf(edges) < 0 ? [...edges].reverse().map(reverse) : edges;
  return `${chain(ordered, 'closedPath').join(' ')} Z`;
}

/** Ring from a left-half edge list running from the axis down to the axis, completed by its mirror. */
export function symmetricRing(leftEdges, axis = AXIS_X) {
  return closedPath(...leftEdges, ...mirrorEdges(leftEdges, axis));
}

/** Several subpaths as one path (e.g. both cuffs as one region). */
export function compound(...paths) {
  return paths.filter(Boolean).join(' ');
}

export { builtPathBounds, flattenBuiltPath, mirrorPath, translatePath } from './pathData.js';
