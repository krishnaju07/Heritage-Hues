/*
 * SVG path data parser (SVG 2 "path data" grammar). Produces absolute commands
 * and keeps the original command letters (M L H V C S Q T A Z) so callers can
 * inspect them; `normalize.js` reduces them to lines and cubics.
 *
 * Error handling follows the SVG specification: rendering stops at the first
 * error, so the commands parsed before it are returned and the rest is dropped.
 */

/** @typedef {{ type: 'M'|'L'|'H'|'V'|'C'|'S'|'Q'|'T'|'A'|'Z', values: number[] }} Command */

const PARAM_COUNT = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const SEPARATOR = /[\s,]*/y;
const COMMAND = /[MmLlHhVvCcSsQqTtAaZz]/;

function createReader(text) {
  let pos = 0;
  const skip = () => {
    SEPARATOR.lastIndex = pos;
    SEPARATOR.exec(text);
    pos = SEPARATOR.lastIndex;
  };
  return {
    done() {
      skip();
      return pos >= text.length;
    },
    peekCommand() {
      skip();
      const ch = text[pos];
      return ch !== undefined && COMMAND.test(ch) ? ch : null;
    },
    takeCommand() {
      const ch = this.peekCommand();
      if (ch) pos += 1;
      return ch;
    },
    /** True when the next token starts a number (implicit command repeat). */
    atNumber() {
      skip();
      const ch = text[pos];
      return ch !== undefined && /[\d.+-]/.test(ch);
    },
    number() {
      skip();
      NUMBER.lastIndex = pos;
      const match = NUMBER.exec(text);
      if (!match) return null;
      pos = NUMBER.lastIndex;
      const value = Number(match[0]);
      return Number.isFinite(value) ? value : null;
    },
    /** Arc flags are a single 0 or 1 and may be written without separators ("a5 5 0 1110 10"). */
    flag() {
      skip();
      const ch = text[pos];
      if (ch !== '0' && ch !== '1') return null;
      pos += 1;
      return ch === '1' ? 1 : 0;
    },
  };
}

function readParams(reader, upper) {
  const count = PARAM_COUNT[upper];
  const values = [];
  for (let i = 0; i < count; i += 1) {
    const value = upper === 'A' && (i === 3 || i === 4) ? reader.flag() : reader.number();
    if (value === null) return null;
    values.push(value);
  }
  return values;
}

/**
 * Parse SVG path data into absolute commands.
 * Relative commands become absolute, implicit repeats become explicit commands, and the extra
 * coordinate pairs after a moveto become linetos. Arc radii are made non-negative.
 *
 * @param {string} d path data
 * @returns {Command[]}
 */
export function parsePath(d) {
  if (typeof d !== 'string' || d.length === 0) return [];
  const reader = createReader(d);
  /** @type {Command[]} */
  const out = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let letter = reader.takeCommand();
  if (letter !== 'M' && letter !== 'm') return [];

  while (letter) {
    const upper = letter.toUpperCase();
    const relative = letter !== upper;
    if (upper === 'Z') {
      out.push({ type: 'Z', values: [] });
      cx = sx;
      cy = sy;
    } else {
      let first = true;
      do {
        const values = readParams(reader, upper);
        if (!values) return out;
        // Extra pairs after a moveto are implicit linetos.
        const type = upper === 'M' && !first ? 'L' : upper;
        const abs = toAbsolute(type, values, relative, cx, cy);
        if (type === 'A') {
          abs[0] = Math.abs(abs[0]);
          abs[1] = Math.abs(abs[1]);
        }
        out.push({ type, values: abs });
        [cx, cy] = endPoint(type, abs, cx, cy);
        if (type === 'M') {
          sx = cx;
          sy = cy;
        }
        first = false;
      } while (reader.atNumber());
    }
    if (reader.done()) break;
    letter = reader.takeCommand();
  }
  return out;
}

function toAbsolute(type, values, relative, cx, cy) {
  if (!relative) return values.slice();
  switch (type) {
    case 'H':
      return [values[0] + cx];
    case 'V':
      return [values[0] + cy];
    case 'A':
      return [values[0], values[1], values[2], values[3], values[4], values[5] + cx, values[6] + cy];
    default:
      return values.map((v, i) => v + (i % 2 === 0 ? cx : cy));
  }
}

function endPoint(type, values, cx, cy) {
  switch (type) {
    case 'H':
      return [values[0], cy];
    case 'V':
      return [cx, values[0]];
    case 'A':
      return [values[5], values[6]];
    default:
      return [values[values.length - 2], values[values.length - 1]];
  }
}
