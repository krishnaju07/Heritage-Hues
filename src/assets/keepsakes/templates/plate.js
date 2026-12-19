import {
  background,
  brandMark,
  description,
  eyebrow,
  garmentPlate,
  label,
  line,
  lookTitle,
  motifAccent,
  rule,
  seasonTag,
  tasselHole,
  title,
} from './_build/slots.js';

/*
 * Plate: the garment on a concrete stage, set like a page of the lookbook —
 * caps serif look title, FABRIC / DETAILS notes and a gold season tag.
 */

const strip = [
  background('choice'),
  garmentPlate([0, 0, 1, 0.6], { bleed: true, padding: 0.1 }),
  tasselHole([0.44, 0.028, 0.12, 0.04]),
  eyebrow([0.1, 0.632, 0.8, 0.022], 'season', { align: 'center' }),
  title([0.08, 0.665, 0.84, 0.115], { align: 'center', size: 0.115, maxLines: 2, valign: 'middle' }),
  motifAccent([0.4, 0.79, 0.2, 0.045]),
  line([0.1, 0.85, 0.8, 0.03], { align: 'center' }),
  brandMark([0.1, 0.915, 0.8, 0.045], { layout: 'stacked', align: 'center' }),
];

const tall = [
  background('stone'),
  garmentPlate([0.05, 0.2, 0.9, 0.56], { ground: 'none', padding: 0.02 }),
  eyebrow([0.08, 0.79, 0.84, 0.018], 'season', { align: 'center' }),
  lookTitle([0.08, 0.815, 0.84, 0.06], { align: 'center', size: 0.07, maxLines: 1, valign: 'middle' }),
  line([0.1, 0.885, 0.8, 0.025], { align: 'center' }),
  brandMark([0.1, 0.95, 0.8, 0.016], { align: 'center' }),
];

const portrait = [
  background('choice'),
  garmentPlate([0.07, 0.05, 0.86, 0.69], { padding: 0.07 }),
  eyebrow([0.07, 0.768, 0.5, 0.022], 'garment'),
  seasonTag([0.5, 0.764, 0.43, 0.026], { align: 'right' }),
  rule([0.07, 0.8, 0.86, 0.004]),
  title([0.07, 0.818, 0.86, 0.08], { size: 0.085, maxLines: 1 }),
  line([0.07, 0.905, 0.55, 0.035]),
  brandMark([0.55, 0.915, 0.38, 0.02], { align: 'right' }),
];

const square = [
  background('choice'),
  garmentPlate([0, 0, 1, 0.75], { bleed: true, padding: 0.07 }),
  title([0.07, 0.785, 0.5, 0.085], { size: 0.075, maxLines: 1, valign: 'middle' }),
  seasonTag([0.6, 0.81, 0.33, 0.035], { align: 'right', valign: 'middle' }),
  line([0.07, 0.885, 0.6, 0.04]),
  brandMark([0.5, 0.9, 0.43, 0.025], { align: 'right' }),
];

const landscape = [
  background('choice'),
  garmentPlate([0, 0, 0.47, 1], { bleed: true, padding: 0.07 }),
  lookTitle([0.53, 0.1, 0.42, 0.15], { size: 0.062, maxLines: 2 }),
  description([0.53, 0.265, 0.41, 0.225], { maxLines: 5 }),
  label([0.53, 0.51, 0.42, 0.125], 'fabric', { maxLines: 2 }),
  label([0.53, 0.645, 0.42, 0.125], 'details', { maxLines: 2 }),
  seasonTag([0.53, 0.79, 0.42, 0.04], { align: 'right' }),
  line([0.53, 0.86, 0.32, 0.04]),
  brandMark([0.6, 0.925, 0.35, 0.025], { align: 'right' }),
];

export const PLATE = Object.freeze({
  id: 'plate',
  name: 'Plate',
  description: 'Your garment on a concrete stage, like a page of the lookbook.',
  grounds: Object.freeze(['paper', 'charcoal']),
  layouts: Object.freeze({ strip, tall, portrait, square, landscape }),
});
