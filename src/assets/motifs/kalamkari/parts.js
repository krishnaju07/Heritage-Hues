/*
 * Shared Kalamkari parts. Kalamkari (Srikalahasti) is drawn freehand with a bamboo kalam: an
 * iron-black outline first, then alizarin, indigo and myrobalan fills. Every part here is a colour
 * field with an `ink` outline plus fine ink vein and dot work.
 */
import { circle, fill, inked, leaf, line, petal, smooth, spiralPoints, stroke } from '../_build/index.js';

/** Outline weight of the kalam line in a ~220-unit motif. */
export const PEN = 1.3;
export const FINE = 0.75;

/** Six (or n) petal blossom with a ringed centre. */
export function bloom(x, y, r, { petals = 6, angle = 0, tip = 'round', colour = 'primary', heart = 'accent' } = {}) {
  const outer = Array.from({ length: petals }, (_, i) =>
    petal({ x, y, length: r, width: r * (petals > 6 ? 0.62 : 0.8), angle: angle + (i * 360) / petals, tip, belly: 0.6 }),
  );
  const veins = Array.from({ length: petals }, (_, i) =>
    petal({ x, y, length: r * 0.72, width: r * 0.16, angle: angle + (i * 360) / petals }),
  );
  return [
    inked(outer, colour, PEN),
    line(veins, 'ink', FINE),
    inked(circle(x, y, r * 0.3), heart, PEN),
    fill(circle(x, y, r * 0.1), 'ink'),
  ];
}

/** Closed teardrop bud on two sepals, pointing along `angle` from its base. */
export function bud(x, y, length, angle = 0, colour = 'primary') {
  const body = petal({ x, y, length, width: length * 0.5, angle, belly: 0.36 });
  const inner = petal({ x, y, length: length * 0.7, width: length * 0.18, angle, belly: 0.4 });
  const sepals = [-1, 1].map((side) =>
    petal({ x, y, length: length * 0.42, width: length * 0.22, angle: angle + side * 38, belly: 0.5 }),
  );
  return [inked(sepals, 'secondary', PEN), inked(body, colour, PEN), line(inner, 'ink', FINE)];
}

/** Leaf with midrib and paired veins. */
export function leafShapes({ x, y, length, width, angle = 0, bend = 0, veins = 4, colour = 'secondary' }) {
  const l = leaf({ x, y, length, width, angle, bend });
  return [inked(l.outline, colour, PEN), line([l.midrib, ...l.veins(veins, 0.7)], 'ink', FINE)];
}

/** Contour of a tapered spiral tendril ending in a tight curl. */
export function curlContour(x, y, { r = 14, turns = 1.4, start = 0, dir = 1, width = 3.2 } = {}) {
  const pts = spiralPoints(x, y, { from: r, to: r * 0.16, turns, start, dir, steps: 30 });
  return stroke(pts, { width, taper: 'end', minWidth: 0.3, samples: 48 });
}

/** Tapered spiral tendril as a filled pen stroke. */
export function curl(x, y, { colour = 'ink', ...options } = {}) {
  return fill(curlContour(x, y, options), colour);
}

/** Smooth pen line through points with a tapered end (stems, tendrils). */
export function penLine(points, width = 2.6, taper = 'end', colour = 'ink') {
  return fill(stroke(points, { width, taper, minWidth: 0.25 }), colour);
}

/** Inked stem of constant width (vines, branches). */
export function stem(points, width, colour = 'secondary', taper = 'none') {
  return inked(stroke(points, { width, taper, minWidth: 0.45, samples: 44 }), colour, PEN * 0.8);
}

/**
 * Side-view lotus head: three tiers of petals fanned from the base point (x, y), scaled by s.
 * Back tier accent, middle and front tiers primary with accent hearts and ink veins.
 */
export function lotusHead(x, y, s = 1) {
  const tier = (angles, length, width, colour, heart) =>
    angles.flatMap((a) => {
      const outer = petal({ x, y, length: length * s, width: width * s, angle: a, belly: 0.5 });
      const shapes = [inked(outer, colour, PEN)];
      if (heart) shapes.push(fill(petal({ x, y, length: length * 0.76 * s, width: width * 0.44 * s, angle: a, belly: 0.52 }), heart));
      shapes.push(line(petal({ x, y, length: length * 0.6 * s, width: width * 0.12 * s, angle: a }), 'ink', FINE));
      return shapes;
    });
  const cup = smooth(
    [
      [x - 15 * s, y - 8 * s],
      [x - 8 * s, y + 6 * s],
      [x, y + 10 * s],
      [x + 8 * s, y + 6 * s],
      [x + 15 * s, y - 8 * s],
      [x, y - 3 * s],
    ],
    { closed: true },
  );
  return [
    ...tier([-64, 64], 70, 25, 'accent', null),
    ...tier([-38, 38], 82, 28, 'accent', 'primary'),
    ...tier([-15, 15], 92, 30, 'primary', 'accent'),
    ...tier([0], 98, 33, 'primary', 'accent'),
    inked(cup, 'secondary', PEN),
  ];
}
