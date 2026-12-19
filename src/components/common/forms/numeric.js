/*
 * Number helpers for sliders, number fields and the angle dial: step
 * snapping without float noise, display formatting and a safe arithmetic
 * parser so designers can type "72*2" or "180/3" (no eval).
 */

/** Decimal places implied by a step (0.01 → 2, 1 → 0, 1e-3 → 3). */
export function decimalsOf(step) {
  if (!Number.isFinite(step)) return 0;
  const text = String(step);
  if (text.includes('e-')) return Number(text.split('e-')[1]);
  const dot = text.indexOf('.');
  return dot < 0 ? 0 : text.length - dot - 1;
}

/**
 * Clamp to [min, max] and snap to the step grid anchored at `min`.
 * @param {number} value
 * @param {{ min?: number, max?: number, step?: number }} bounds
 */
export function normalizeValue(value, { min = -Infinity, max = Infinity, step = 1 } = {}) {
  if (!Number.isFinite(value)) return Number.isFinite(min) ? min : 0;
  let next = Math.min(max, Math.max(min, value));
  if (step > 0) {
    const base = Number.isFinite(min) ? min : 0;
    next = Math.round((next - base) / step) * step + base;
    // Snapping can overshoot max when (max - min) is not a multiple of step.
    if (next > max) next -= step;
    next = Number(next.toFixed(decimalsOf(step)));
  }
  return Object.is(next, -0) ? 0 : next;
}

/** Plain display string for a value at a step's precision ("0.45", "72"). */
export function formatNumber(value, step = 1) {
  if (!Number.isFinite(value)) return '';
  const decimals = decimalsOf(step);
  const text = value.toFixed(decimals);
  // "-0.00" for tiny negatives reads as a bug; show plain zero.
  return Number(text) === 0 ? (0).toFixed(decimals) : text;
}

/**
 * Parse typed numbers and simple arithmetic: + - * / and parentheses,
 * comma or dot decimals, a trailing unit ("72px", "45°") is ignored.
 * @param {string} input
 * @returns {number} NaN when it is not a valid expression
 */
export function parseNumericInput(input) {
  if (typeof input !== 'string') return Number(input);
  const source = input.trim().replace(/,/g, '.').replace(/[a-z%°\s]+$/i, '').replace(/\s+/g, '');
  if (!source || !/^[\d.+\-*/()]+$/.test(source)) return Number.NaN;
  let position = 0;

  const peek = () => source[position];
  const number = () => {
    const match = /^\d*\.?\d+|^\d+\.?/.exec(source.slice(position));
    if (!match) throw new SyntaxError('number expected');
    position += match[0].length;
    return Number(match[0]);
  };
  const factor = () => {
    if (peek() === '-') {
      position += 1;
      return -factor();
    }
    if (peek() === '+') {
      position += 1;
      return factor();
    }
    if (peek() === '(') {
      position += 1;
      const value = expression();
      if (peek() !== ')') throw new SyntaxError(') expected');
      position += 1;
      return value;
    }
    return number();
  };
  const term = () => {
    let value = factor();
    while (peek() === '*' || peek() === '/') {
      const operator = source[position];
      position += 1;
      const right = factor();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  };
  function expression() {
    let value = term();
    while (peek() === '+' || peek() === '-') {
      const operator = source[position];
      position += 1;
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  try {
    const result = expression();
    return position === source.length && Number.isFinite(result) ? result : Number.NaN;
  } catch {
    // Malformed expression: the caller keeps the previous value.
    return Number.NaN;
  }
}

/** Keyboard step for a key event: Shift multiplies (default ×10). */
export function keyboardStep(event, step, largeStep = step * 10) {
  return event.shiftKey ? largeStep : step;
}
