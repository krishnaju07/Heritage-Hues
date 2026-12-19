/*
 * Reading and transforming path data built by path.js (absolute M, L, C, Z
 * only): mirroring, translation, flattening and curve bounds. Garment assets
 * may not import the engine, so these small readers live with the builder.
 */
import { ARTBOARD } from '@/constants';

/** Vertical centre line of the artboard: every symmetric garment mirrors about it. */
export const AXIS_X = ARTBOARD.width / 2;

const fmt = (value) => {
  const rounded = Math.round(value * 10) / 10;
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

/** "x y" with one decimal, the number format of every garment path. */
export const formatPoint = (x, y) => `${fmt(x)} ${fmt(y)}`;
const pt = formatPoint;

/** Mirrored copy of a path built by this module (any number of subpaths). */
export function mirrorPath(d, axis = AXIS_X) {
  return subpathsOf(d)
    .map(({ points, closed }) => {
      const mirrored = points.map((cmd) => ({
        type: cmd.type,
        values: cmd.values.map((v, i) => (i % 2 === 0 ? 2 * axis - v : v)),
      }));
      return formatSubpath(reverseCommands(mirrored), closed);
    })
    .join(' ');
}

const TOKEN = /[MLCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
const ARITY = { M: 2, L: 2, C: 6, Z: 0 };

/** @returns {Array<{ type: 'M'|'L'|'C'|'Z', values: number[] }>} */
function commandsOf(d) {
  const tokens = String(d).match(TOKEN) ?? [];
  const out = [];
  let i = 0;
  while (i < tokens.length) {
    const type = tokens[i].toUpperCase();
    if (!(type in ARITY)) throw new Error(`garment path: unsupported token "${tokens[i]}"`);
    const values = tokens.slice(i + 1, i + 1 + ARITY[type]).map(Number);
    if (values.length !== ARITY[type] || values.some((v) => !Number.isFinite(v))) {
      throw new Error(`garment path: malformed "${type}" command`);
    }
    out.push({ type, values });
    i += 1 + ARITY[type];
  }
  return out;
}

/** Split into subpaths: each is a list of drawing commands starting with M. */
function subpathsOf(d) {
  const subpaths = [];
  let current = null;
  for (const cmd of commandsOf(d)) {
    if (cmd.type === 'M') {
      current = { points: [cmd], closed: false };
      subpaths.push(current);
    } else if (cmd.type === 'Z') {
      if (current) current.closed = true;
    } else if (current) current.points.push(cmd);
  }
  return subpaths;
}

function reverseCommands(cmds) {
  const ends = cmds.map((c) => c.values.slice(-2));
  const out = [{ type: 'M', values: ends[ends.length - 1] }];
  for (let i = cmds.length - 1; i > 0; i -= 1) {
    const cmd = cmds[i];
    const prevEnd = ends[i - 1];
    if (cmd.type === 'C') {
      const [x1, y1, x2, y2] = cmd.values;
      out.push({ type: 'C', values: [x2, y2, x1, y1, ...prevEnd] });
    } else out.push({ type: 'L', values: prevEnd });
  }
  return out;
}

function formatSubpath(cmds, closed) {
  const body = cmds
    .map((c) => {
      const pairs = [];
      for (let i = 0; i < c.values.length; i += 2) pairs.push(pt(c.values[i], c.values[i + 1]));
      return `${c.type} ${pairs.join(' ')}`;
    })
    .join(' ');
  return closed ? `${body} Z` : body;
}

/**
 * Translate a path built by this module.
 * @param {string} d
 * @param {number} dx
 * @param {number} dy
 */
export function translatePath(d, dx, dy) {
  return subpathsOf(d)
    .map(({ points, closed }) =>
      formatSubpath(
        points.map((c) => ({
          type: c.type,
          values: c.values.map((v, i) => (i % 2 === 0 ? v + dx : v + dy)),
        })),
        closed,
      ),
    )
    .join(' ');
}

/**
 * Polylines approximating a path built by this module.
 * @param {string} d
 * @param {number} [steps] samples per cubic segment
 * @returns {Array<{ points: Array<[number, number]>, closed: boolean }>}
 */
export function flattenBuiltPath(d, steps = 16) {
  return subpathsOf(d).map(({ points, closed }) => {
    const out = [[points[0].values[0], points[0].values[1]]];
    let [x0, y0] = out[0];
    for (const cmd of points.slice(1)) {
      if (cmd.type === 'C') {
        const [x1, y1, x2, y2, x3, y3] = cmd.values;
        for (let s = 1; s <= steps; s += 1) {
          const t = s / steps;
          const u = 1 - t;
          out.push([
            u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
            u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
          ]);
        }
      } else out.push([cmd.values[0], cmd.values[1]]);
      [x0, y0] = cmd.values.slice(-2);
    }
    return { points: out, closed };
  });
}

/**
 * Bounds of the curve (not of its control points) of a path built by this module.
 * @param {string} d
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function builtPathBounds(d) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const { points } of flattenBuiltPath(d, 24)) {
    for (const [x, y] of points) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, width: 0, height: 0 };
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
