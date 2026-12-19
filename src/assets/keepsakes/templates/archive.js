import {
  background,
  brandMark,
  eyebrow,
  label,
  line,
  motifAccent,
  palette,
  printField,
  rule,
  tasselHole,
  title,
} from './_build/slots.js';

/*
 * Archive card: a museum label for the print. A shadowed swatch like the
 * lookbook's Print Archive tiles, a motif detail roundel, FABRIC / DETAILS
 * notes and the colour story.
 */

const strip = [
  background('choice'),
  tasselHole([0.44, 0.028, 0.12, 0.04]),
  printField([0.1, 0.085, 0.8, 0.27], { aspect: 1, anchor: 'top', shadow: true }),
  title([0.08, 0.375, 0.84, 0.09], { align: 'center', size: 0.1, maxLines: 2, valign: 'middle' }),
  rule([0.3, 0.476, 0.4, 0.008], { ornament: true }),
  label([0.1, 0.5, 0.8, 0.115], 'fabric', { align: 'center', maxLines: 3 }),
  label([0.1, 0.625, 0.8, 0.135], 'details', { align: 'center', maxLines: 4 }),
  motifAccent([0.3, 0.77, 0.4, 0.075], { frame: 'circle' }),
  line([0.1, 0.86, 0.8, 0.03], { align: 'center' }),
  brandMark([0.1, 0.915, 0.8, 0.045], { layout: 'stacked', align: 'center' }),
];

const tall = [
  background('choice'),
  printField([0.1, 0.17, 0.8, 0.41], { aspect: 1, anchor: 'top', shadow: true }),
  title([0.08, 0.6, 0.84, 0.06], { align: 'center', size: 0.08, maxLines: 1, valign: 'middle' }),
  rule([0.35, 0.672, 0.3, 0.006], { ornament: true }),
  label([0.1, 0.7, 0.38, 0.1], 'fabric', { maxLines: 3 }),
  label([0.52, 0.7, 0.38, 0.1], 'details', { maxLines: 3 }),
  motifAccent([0.4, 0.808, 0.2, 0.055], { frame: 'circle' }),
  palette([0.25, 0.876, 0.5, 0.014], { align: 'center' }),
  line([0.1, 0.9, 0.8, 0.02], { align: 'center' }),
  brandMark([0.1, 0.95, 0.8, 0.014], { align: 'center' }),
];

const portrait = [
  background('choice'),
  printField([0.12, 0.065, 0.76, 0.56], { aspect: 1, anchor: 'top', shadow: true }),
  title([0.1, 0.64, 0.8, 0.06], { align: 'center', size: 0.07, maxLines: 1, valign: 'middle' }),
  rule([0.1, 0.712, 0.8, 0.004]),
  motifAccent([0.1, 0.735, 0.2, 0.135], { frame: 'circle' }),
  label([0.34, 0.732, 0.27, 0.15], 'fabric', { minMm: 1.8 }),
  label([0.64, 0.732, 0.27, 0.15], 'details', { minMm: 1.8 }),
  palette([0.34, 0.888, 0.4, 0.02]),
  line([0.1, 0.925, 0.5, 0.03]),
  brandMark([0.55, 0.935, 0.36, 0.018], { align: 'right' }),
];

const square = [
  background('choice'),
  printField([0.07, 0.07, 0.5, 0.5], { aspect: 1, shadow: true }),
  motifAccent([0.63, 0.08, 0.29, 0.29], { frame: 'circle' }),
  palette([0.63, 0.42, 0.3, 0.045], { align: 'center', shape: 'circle' }),
  line([0.6, 0.505, 0.36, 0.045], { align: 'center' }),
  title([0.07, 0.615, 0.86, 0.085], { size: 0.072, maxLines: 1, valign: 'middle' }),
  rule([0.07, 0.712, 0.86, 0.004]),
  label([0.07, 0.735, 0.42, 0.155], 'fabric', { maxLines: 3 }),
  label([0.52, 0.735, 0.41, 0.155], 'details', { maxLines: 3 }),
  brandMark([0.07, 0.915, 0.86, 0.025]),
];

const landscape = [
  background('choice'),
  printField([0.05, 0.08, 0.41, 0.84], { aspect: 1, anchor: 'left', shadow: true }),
  motifAccent([0.37, 0.63, 0.12, 0.22], { frame: 'circle' }),
  eyebrow([0.55, 0.12, 0.4, 0.035], 'garment-season'),
  title([0.55, 0.17, 0.4, 0.17], { size: 0.08, maxLines: 2 }),
  rule([0.55, 0.37, 0.4, 0.004]),
  label([0.55, 0.405, 0.19, 0.24], 'fabric'),
  label([0.76, 0.405, 0.19, 0.24], 'details'),
  palette([0.55, 0.68, 0.4, 0.045]),
  line([0.55, 0.78, 0.4, 0.045]),
  brandMark([0.55, 0.88, 0.4, 0.028]),
];

export const ARCHIVE = Object.freeze({
  id: 'archive',
  name: 'Archive card',
  description: 'A museum label for your print: swatch, motif detail and notes.',
  grounds: Object.freeze(['paper', 'charcoal']),
  layouts: Object.freeze({ strip, tall, portrait, square, landscape }),
});
