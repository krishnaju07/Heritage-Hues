import {
  background,
  borderBand,
  brandMark,
  eyebrow,
  garmentPlate,
  line,
  palette,
  panel,
  rule,
  seasonTag,
  tasselHole,
  title,
} from './_build/slots.js';

/*
 * Pair: front and back side by side on a concrete wall, with the border
 * running along an ivory caption strip.
 */

const plate = (rect, view) => garmentPlate(rect, { view, ground: 'none', padding: 0.03 });
const viewLabel = (rect, view) => eyebrow(rect, view, { align: 'center', tone: 'stone' });

const strip = [
  background('stone'),
  tasselHole([0.44, 0.028, 0.12, 0.04]),
  plate([0.06, 0.075, 0.88, 0.32], 'front'),
  viewLabel([0.1, 0.402, 0.8, 0.02], 'front'),
  plate([0.06, 0.44, 0.88, 0.32], 'back'),
  viewLabel([0.1, 0.767, 0.8, 0.02], 'back'),
  panel([0, 0.81, 1, 0.19], { bleed: true }),
  borderBand([0, 0.8, 1, 0.032], { bleed: true, outer: 'bottom', tone: 'choice' }),
  title([0.08, 0.842, 0.84, 0.055], { align: 'center', size: 0.1, maxLines: 1, valign: 'middle', tone: 'choice' }),
  line([0.1, 0.902, 0.8, 0.025], { align: 'center', tone: 'choice' }),
  brandMark([0.1, 0.945, 0.8, 0.02], { align: 'center', tone: 'choice' }),
];

const tall = [
  background('stone'),
  plate([0.06, 0.16, 0.88, 0.3], 'front'),
  viewLabel([0.1, 0.465, 0.8, 0.014], 'front'),
  plate([0.06, 0.49, 0.88, 0.3], 'back'),
  viewLabel([0.1, 0.795, 0.8, 0.014], 'back'),
  panel([0, 0.835, 1, 0.165], { bleed: true }),
  borderBand([0, 0.825, 1, 0.024], { bleed: true, outer: 'bottom', tone: 'choice' }),
  title([0.08, 0.862, 0.84, 0.045], { align: 'center', size: 0.075, maxLines: 1, valign: 'middle', tone: 'choice' }),
  line([0.1, 0.913, 0.8, 0.02], { align: 'center', tone: 'choice' }),
  brandMark([0.1, 0.952, 0.8, 0.014], { align: 'center', tone: 'choice' }),
];

const portrait = [
  background('stone'),
  plate([0.04, 0.06, 0.46, 0.66], 'front'),
  plate([0.5, 0.06, 0.46, 0.66], 'back'),
  viewLabel([0.04, 0.735, 0.46, 0.02], 'front'),
  viewLabel([0.5, 0.735, 0.46, 0.02], 'back'),
  panel([0, 0.8, 1, 0.2], { bleed: true }),
  borderBand([0, 0.785, 1, 0.032], { bleed: true, outer: 'bottom', tone: 'choice' }),
  seasonTag([0.07, 0.83, 0.6, 0.024], { tone: 'choice' }),
  title([0.07, 0.856, 0.86, 0.058], { size: 0.072, maxLines: 1, valign: 'middle', tone: 'choice' }),
  line([0.07, 0.922, 0.5, 0.03], { tone: 'choice' }),
  brandMark([0.5, 0.93, 0.43, 0.018], { align: 'right', tone: 'choice' }),
];

const square = [
  background('stone'),
  plate([0.03, 0.045, 0.47, 0.64], 'front'),
  plate([0.5, 0.045, 0.47, 0.64], 'back'),
  viewLabel([0.03, 0.695, 0.47, 0.028], 'front'),
  viewLabel([0.5, 0.695, 0.47, 0.028], 'back'),
  panel([0, 0.775, 1, 0.225], { bleed: true }),
  borderBand([0, 0.76, 1, 0.035], { bleed: true, outer: 'bottom', tone: 'choice' }),
  seasonTag([0.07, 0.8, 0.6, 0.03], { tone: 'choice' }),
  title([0.07, 0.832, 0.86, 0.07], { size: 0.068, maxLines: 1, valign: 'middle', tone: 'choice' }),
  line([0.07, 0.91, 0.5, 0.04], { tone: 'choice' }),
  brandMark([0.5, 0.92, 0.43, 0.024], { align: 'right', tone: 'choice' }),
];

const landscape = [
  background('choice'),
  panel([0, 0, 0.64, 1], { bleed: true, ground: 'stone' }),
  plate([0.02, 0.05, 0.3, 0.82], 'front'),
  plate([0.32, 0.05, 0.3, 0.82], 'back'),
  viewLabel([0.02, 0.895, 0.3, 0.03], 'front'),
  viewLabel([0.32, 0.895, 0.3, 0.03], 'back'),
  borderBand([0.64, 0, 0.045, 1], { bleed: true, orientation: 'vertical', outer: 'left', tone: 'choice' }),
  seasonTag([0.73, 0.145, 0.23, 0.04]),
  title([0.73, 0.205, 0.23, 0.3], { size: 0.085, maxLines: 3 }),
  rule([0.73, 0.535, 0.06, 0.006]),
  line([0.73, 0.57, 0.23, 0.05]),
  palette([0.73, 0.72, 0.23, 0.05]),
  brandMark([0.73, 0.88, 0.23, 0.03]),
];

export const PAIR = Object.freeze({
  id: 'pair',
  name: 'Pair',
  description: 'Front and back together, the way a designer pins up a look.',
  grounds: Object.freeze(['paper', 'charcoal']),
  layouts: Object.freeze({ strip, tall, portrait, square, landscape }),
});
