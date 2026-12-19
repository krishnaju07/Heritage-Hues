import {
  background,
  borderBand,
  brandMark,
  eyebrow,
  frame,
  line,
  motifAccent,
  palette,
  panel,
  printField,
  rule,
  tasselHole,
  title,
} from './_build/slots.js';

/*
 * Heirloom: the visitor's print as a full-bleed field, framed or banded by a
 * border from the project, like a length of cloth kept folded in a chest.
 * The title sits on an ivory plaque (set vertically on a bookmark).
 */

const strip = [
  background('paper'),
  printField([0, 0, 1, 1], { bleed: true }),
  borderBand([0, 0, 0.17, 1], { bleed: true, orientation: 'vertical', outer: 'left' }),
  borderBand([0.83, 0, 0.17, 1], { bleed: true, orientation: 'vertical', outer: 'right' }),
  tasselHole([0.44, 0.028, 0.12, 0.04]),
  panel([0.25, 0.36, 0.5, 0.585], { rule: 0.035, shadow: true }),
  motifAccent([0.36, 0.39, 0.28, 0.075]),
  title([0.3, 0.485, 0.26, 0.36], { rotate: -90, size: 0.13, align: 'left', valign: 'middle', tone: 'choice', maxLines: 1 }),
  line([0.55, 0.485, 0.16, 0.36], { rotate: -90, size: 0.062, align: 'left', valign: 'middle', tone: 'choice' }),
  brandMark([0.27, 0.875, 0.46, 0.05], { layout: 'stacked', align: 'center', tone: 'choice' }),
];

const tall = [
  background('choice'),
  printField([0, 0, 1, 0.8], { bleed: true }),
  borderBand([0, 0.725, 1, 0.075], { bleed: true, outer: 'bottom' }),
  eyebrow([0.1, 0.832, 0.8, 0.02], 'garment-season', { align: 'center' }),
  title([0.08, 0.856, 0.84, 0.06], { align: 'center', size: 0.085, maxLines: 1 }),
  line([0.1, 0.92, 0.8, 0.025], { align: 'center' }),
  brandMark([0.1, 0.955, 0.8, 0.016], { align: 'center' }),
];

const portrait = [
  background('paper'),
  printField([0, 0, 1, 1], { bleed: true }),
  frame({ inset: 0.05 }, { width: 0.075 }),
  panel([0.19, 0.615, 0.62, 0.275], { rule: 0.018, shadow: true }),
  eyebrow([0.22, 0.65, 0.56, 0.022], 'garment-season', { align: 'center', tone: 'choice' }),
  title([0.22, 0.68, 0.56, 0.085], { align: 'center', size: 0.082, tone: 'choice', maxLines: 1, valign: 'middle' }),
  rule([0.44, 0.774, 0.12, 0.012], { ornament: true, tone: 'choice' }),
  line([0.22, 0.795, 0.56, 0.032], { align: 'center', tone: 'choice' }),
  brandMark([0.22, 0.84, 0.56, 0.018], { align: 'center', tone: 'choice' }),
];

const square = [
  background('paper'),
  printField([0, 0, 1, 1], { bleed: true }),
  frame({ inset: 0.055 }, { width: 0.085 }),
  panel([0.18, 0.56, 0.64, 0.3], { rule: 0.022, shadow: true }),
  eyebrow([0.22, 0.6, 0.56, 0.028], 'garment-season', { align: 'center', tone: 'choice' }),
  title([0.22, 0.637, 0.56, 0.09], { align: 'center', size: 0.075, tone: 'choice', maxLines: 1, valign: 'middle' }),
  line([0.22, 0.735, 0.56, 0.04], { align: 'center', tone: 'choice' }),
  brandMark([0.22, 0.792, 0.56, 0.024], { align: 'center', tone: 'choice' }),
];

const landscape = [
  background('choice'),
  printField([0, 0, 0.56, 1], { bleed: true }),
  borderBand([0.56, 0, 0.075, 1], { bleed: true, orientation: 'vertical', outer: 'right' }),
  eyebrow([0.7, 0.15, 0.26, 0.04], 'garment-season'),
  title([0.7, 0.215, 0.26, 0.31], { size: 0.1, maxLines: 3 }),
  rule([0.7, 0.55, 0.07, 0.006]),
  line([0.7, 0.585, 0.26, 0.05]),
  palette([0.7, 0.72, 0.26, 0.055]),
  brandMark([0.7, 0.875, 0.26, 0.03]),
];

export const HEIRLOOM = Object.freeze({
  id: 'heirloom',
  name: 'Heirloom',
  description: 'Your print as a length of cloth, edged with your border.',
  grounds: Object.freeze(['paper', 'charcoal']),
  layouts: Object.freeze({ strip, tall, portrait, square, landscape }),
});
