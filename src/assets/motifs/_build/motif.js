/*
 * Motif definition helpers: shape factories, the Ajrakh "resist layering" helper and defineMotif,
 * which checks every definition once at module load so a malformed motif fails fast in tests.
 */
import { toPathData } from './geometry.js';

const SLOTS = ['primary', 'secondary', 'accent', 'ink'];
const HEX = /^#[0-9a-f]{6}$/i;
const ID = /^[a-z]+(-[a-z0-9]+)+$/;

/** Filled shape. */
export function fill(contours, slot, options = {}) {
  const shape = { d: toPathData(contours), fill: slot };
  if (options.opacity !== undefined) shape.opacity = options.opacity;
  if (options.fillRule) shape.fillRule = options.fillRule;
  if (options.stroke) {
    shape.stroke = options.stroke;
    shape.strokeWidth = options.strokeWidth ?? 1.5;
  }
  return shape;
}

/** Stroked line art (fill none): the kalam outline and vein work. */
export function line(contours, slot = 'ink', strokeWidth = 1.5, options = {}) {
  const shape = { d: toPathData(contours), fill: 'none', stroke: slot, strokeWidth };
  if (options.opacity !== undefined) shape.opacity = options.opacity;
  return shape;
}

/** Filled shape with an ink outline (Kalamkari: colour field + black pen line). */
export const inked = (contours, slot, strokeWidth = 1.6, options = {}) =>
  fill(contours, slot, { ...options, stroke: 'ink', strokeWidth });

/**
 * Ajrakh resist layering: the same shape drawn at successive insets, e.g.
 * [['ink', 0], ['accent', 2.5], ['primary', 5]] → black outline, ivory resist line, madder field.
 * @param {(inset: number) => object} build  returns contours for an inset distance
 */
export function layered(build, steps) {
  return steps.map(([slot, inset, options]) => fill(build(inset), slot, options));
}

/** Recursively freeze plain data (presets and motifs are shared, never mutated). */
export const deepFreeze = (value) => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};

/**
 * Validate and freeze a MotifDef (docs/ARCHITECTURE.md §6).
 * @returns {Readonly<import('../index.js').MotifDef>}
 */
export function defineMotif(def) {
  const { id, name, category, tags, size, shapes, defaultColors } = def;
  const fail = (why) => {
    throw new Error(`Motif "${id}": ${why}`);
  };
  if (!ID.test(id ?? '')) fail('id must be kebab-case');
  if (!name) fail('missing name');
  if (!category || !id.startsWith(`${category}-`)) fail('id must start with its category');
  if (!Array.isArray(tags) || tags.length === 0) fail('needs search tags');
  if (!Array.isArray(size) || size.length !== 2 || !(size[0] > 0 && size[1] > 0)) fail('bad size');
  if (!Array.isArray(shapes) || shapes.length === 0) fail('no shapes');
  for (const slot of SLOTS) if (!HEX.test(defaultColors?.[slot] ?? '')) fail(`defaultColors.${slot} must be hex`);
  shapes.forEach((s, i) => {
    if (!s.d || !s.d.startsWith('M')) fail(`shape ${i} has no path data`);
    if (s.fill !== 'none' && !SLOTS.includes(s.fill)) fail(`shape ${i} has bad fill`);
    if (s.fill === 'none' && !s.stroke) fail(`shape ${i} draws nothing`);
  });
  return deepFreeze({
    id,
    name,
    category,
    tags: [...new Set(tags)],
    size: [size[0], size[1]],
    shapes,
    defaultColors: { ...defaultColors },
    tileable: Boolean(def.tileable),
    continuous: Boolean(def.tileable || def.continuous),
    origin: def.origin ?? '',
  });
}

/** Default dye sets per craft family (each motif may override). */
export const DYES = Object.freeze({
  ajrakh: { primary: '#a3262a', secondary: '#1f2c55', accent: '#f3ead8', ink: '#1a1512' },
  kalamkari: { primary: '#b23a2e', secondary: '#2c4d7e', accent: '#d9a13b', ink: '#1d1714' },
  floral: { primary: '#c8452f', secondary: '#4d6b3a', accent: '#e9b546', ink: '#3a2418' },
  paisley: { primary: '#b8323a', secondary: '#e0a33a', accent: '#f3e6cc', ink: '#2a1a16' },
  geometric: { primary: '#1f2c55', secondary: '#a3262a', accent: '#c9a24a', ink: '#191513' },
});
