/*
 * Display scales for numeric controls. Documents store fractions (0…1) and
 * garment units; people read percentages, degrees and px. A scale converts a
 * LIMITS entry into slider bounds plus a pair of value converters.
 */

/** @typedef {{ min: number, max: number, step: number, default?: number }} Limit */
/** @typedef {'units'|'percent'|'degrees'|'count'|'ratio'} DisplayScale */

const UNIT_LABEL = { units: 'px', percent: '%', degrees: '°', count: '', ratio: '×' };
const FACTOR = { units: 1, percent: 100, degrees: 1, count: 1, ratio: 1 };

/** Round away binary noise so 0.07 * 100 reads 7, not 7.000000000000001. */
const tidy = (value) => Math.round(value * 1e6) / 1e6;

/**
 * Slider bounds and converters for a limit shown on a display scale.
 * @param {Limit} limit
 * @param {DisplayScale} [scale]
 */
export function toDisplayLimit(limit, scale = 'units') {
  const factor = FACTOR[scale] ?? 1;
  return {
    min: tidy(limit.min * factor),
    max: tidy(limit.max * factor),
    step: tidy(limit.step * factor),
    unit: UNIT_LABEL[scale] ?? '',
    toDisplay: (value) => tidy(value * factor),
    fromDisplay: (value) => clampToLimit(tidy(value / factor), limit),
  };
}

/**
 * Clamp a document value to a limit and snap it to the limit's step.
 * Non-finite input falls back to the default (or min).
 * @param {number} value
 * @param {Limit} limit
 */
export function clampToLimit(value, limit) {
  const fallback = limit.default ?? limit.min;
  if (!Number.isFinite(value)) return fallback;
  const clamped = Math.min(limit.max, Math.max(limit.min, value));
  const steps = Math.round((clamped - limit.min) / limit.step);
  return tidy(Math.min(limit.max, limit.min + steps * limit.step));
}

/**
 * Format a document value for read-only display ("72 px", "45 %", "-30°").
 * @param {number} value
 * @param {DisplayScale} [scale]
 */
export function formatValue(value, scale = 'units') {
  const display = tidy(value * (FACTOR[scale] ?? 1));
  const text = Number.isInteger(display) ? String(display) : display.toFixed(1);
  const unit = UNIT_LABEL[scale] ?? '';
  if (!unit) return text;
  return scale === 'degrees' ? `${text}${unit}` : `${text} ${unit}`;
}
