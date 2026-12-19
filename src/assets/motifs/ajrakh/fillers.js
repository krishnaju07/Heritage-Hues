/*
 * Ajrakh lattice fillers: the small figures that crowd the spaces of a block-printed medallion
 * lattice (the coral field of Print Archive 01). Each is a group, so one print layer places a whole
 * cluster and a four-layer region can still carry the full density of the original.
 */
import { circle, defineMotif, diamond, dotsAlong, dotsOnCircle, fill, lobed, petal, petalRing, polar, rect, scale } from '../_build/index.js';

const C = 100;
const CORAL = { primary: '#e8664f', secondary: '#fbc0a0', accent: '#f48a6e', ink: '#d84a3e' };

/** Nested lozenge, outline → fill → inner outline → fill → heart, in the tone-on-tone of a lace block. */
function lozenge(x, y, r) {
  return [
    fill(diamond(x, y, r), 'ink'),
    fill(diamond(x, y, r * 0.86), 'secondary'),
    fill(diamond(x, y, r * 0.62), 'primary'),
    fill(diamond(x, y, r * 0.5), 'secondary'),
    fill(diamond(x, y, r * 0.24), 'ink'),
  ];
}

export const ajrakhLaceRoundel = defineMotif({
  id: 'ajrakh-lace-roundel',
  name: 'Lace roundel',
  category: 'ajrakh',
  tags: ['roundel', 'rosette', 'lace', 'lozenge', 'diamond', 'filler', 'cluster', 'archive-01', 'coral'],
  size: [200, 200],
  defaultColors: CORAL,
  origin: 'A scalloped lace roundel pointed by four small lozenges: the cluster at the centre of each Print Archive 01 lattice cell.',
  shapes: (() => {
    const edge = lobed(C, C, 24, 53, 7.6);
    return [
      fill(circle(C, C, 61), 'ink'),
      fill(circle(C, C, 59), 'secondary'),
      fill(edge, 'primary'),
      fill(scale(edge, 0.955, 0.955, C, C), 'secondary'),
      fill(dotsOnCircle(C, C, 55.4, 24, 1.5, 7.5), 'primary'),
      fill(circle(C, C, 46), 'accent'),
      fill(circle(C, C, 44), 'secondary'),
      fill(petalRing({ x: C, y: C, count: 12, length: 42, width: 12.5, base: 0 }), 'primary'),
      fill(petalRing({ x: C, y: C, count: 12, length: 37, width: 6.4, base: 0 }), 'secondary'),
      fill(petalRing({ x: C, y: C, count: 12, length: 30, width: 6, offset: 15, base: 0 }), 'accent'),
      fill(dotsOnCircle(C, C, 40, 12, 1.7, 15), 'ink'),
      fill(circle(C, C, 15), 'ink'),
      fill(circle(C, C, 12.4), 'secondary'),
      fill(petalRing({ x: C, y: C, count: 8, length: 11, width: 4.4 }), 'primary'),
      fill(circle(C, C, 3.4), 'ink'),
      ...[0, 90, 180, 270].flatMap((a) => lozenge(...polar(C, C, 79, a), 19)),
    ];
  })(),
});

export const ajrakhBuddedSquare = defineMotif({
  id: 'ajrakh-budded-square',
  name: 'Budded square',
  category: 'ajrakh',
  tags: ['square', 'block', 'bud', 'chaukor', 'filler', 'cluster', 'archive-01', 'coral', 'saffron'],
  size: [200, 200],
  defaultColors: { ...CORAL, accent: '#f5b21a' },
  origin: 'A framed square block with a saffron bud at each corner: the filler between the medallions of Print Archive 01.',
  shapes: (() => {
    const box = (d) => rect(40 + d, 40 + d, 120 - 2 * d, 120 - 2 * d);
    const corners = [45, 135, 225, 315];
    return [
      fill(box(0), 'ink'),
      fill(box(2.4), 'secondary'),
      fill(box(9), 'primary'),
      fill(box(11.2), 'secondary'),
      fill(dotsAlong(box(5.6), 32, 1.35), 'primary'),
      fill(box(19), 'ink'),
      fill(box(21), 'secondary'),
      fill(petalRing({ x: C, y: C, count: 4, length: 36, width: 20, offset: 45, tip: 'round' }), 'primary'),
      fill(petalRing({ x: C, y: C, count: 4, length: 29, width: 10, offset: 45, tip: 'round' }), 'secondary'),
      fill(petalRing({ x: C, y: C, count: 4, length: 30, width: 7.6 }), 'ink'),
      fill(circle(C, C, 9), 'ink'),
      fill(circle(C, C, 6.6), 'secondary'),
      fill(circle(C, C, 3), 'primary'),
      // Saffron buds: flame-shaped, pointing out from each corner.
      fill(corners.map((a) => petal({ x: polar(C, C, 88, a)[0], y: polar(C, C, 88, a)[1], length: 46, width: 30, angle: a, belly: 0.34 })), 'ink'),
      fill(corners.map((a) => petal({ x: polar(C, C, 91, a)[0], y: polar(C, C, 91, a)[1], length: 40, width: 24, angle: a, belly: 0.34 })), 'accent'),
      fill(corners.map((a) => circle(...polar(C, C, 103, a), 4.6)), 'ink'),
    ];
  })(),
});
