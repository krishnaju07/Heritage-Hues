/* Ajrakh medallions and framed figures: mihrab arch, carnation roundel, diamond medallion, phool cross. */
import {
  DYES,
  circle,
  compoundStarInner,
  defineMotif,
  dotsAlong,
  dotsOnCircle,
  fill,
  insetPolygon,
  layered,
  mirrored,
  petal,
  petalRing,
  place,
  polar,
  polygon,
  rect,
  starPoints,
  stroke,
} from '../_build/index.js';

const RESIST = [
  ['ink', 0],
  ['accent', 2.4],
];

const petalsAt = (x, y, count, length, width, offset = 0, tip = 'sharp') =>
  petalRing({ x, y, count, length, width, offset, tip });

const boss = (x, y, r) => [
  fill(circle(x, y, r), 'ink'),
  fill(circle(x, y, r * 0.7), 'accent'),
  fill(circle(x, y, r * 0.38), 'primary'),
];

/** Pointed ogee arch (mihrab) on columns, inset by d. */
function archOutline(d) {
  return mirrored(
    [
      [80, 5 + d * 1.7, true],
      [89, 13 + d * 1.2],
      [106, 24 + d],
      [127, 40 + d * 0.9],
      [142, 61 + d * 0.6],
      [150 - d, 84],
      [152 - d, 102, true],
      [152 - d, 215 - d, true],
      [80, 215 - d, true],
    ],
    80,
  );
}

export const ajrakhMihrab = defineMotif({
  id: 'ajrakh-mihrab',
  name: 'Mihrab arch',
  category: 'ajrakh',
  tags: ['mihrab', 'arch', 'niche', 'tree', 'panel', 'architecture'],
  size: [160, 220],
  defaultColors: DYES.ajrakh,
  origin: 'The pointed prayer-niche arch frames a flowering tree, the panel motif of Ajrakh end pieces (pallav).',
  shapes: (() => {
    const leaves = [178, 150, 122, 96].flatMap((y, i) =>
      [-1, 1].map((side) => petal({ x: 80, y, length: 30 - i * 3, width: 12 - i, angle: side * (58 - i * 4), belly: 0.5 })),
    );
    const steps = [
      rect(52, 196, 56, 8),
      rect(60, 188, 40, 8),
    ];
    return [
      ...layered(archOutline, [...RESIST, ['primary', 4.8]]),
      fill(dotsAlong(archOutline(11.4), 58, 1.8), 'accent'),
      ...layered(archOutline, [
        ['ink', 18],
        ['accent', 20.4],
        ['secondary', 22.8],
      ]),
      fill(rect(8, 98, 18, 7), 'ink'),
      fill(rect(134, 98, 18, 7), 'ink'),
      fill(stroke([[80, 192], [80, 150], [80, 104], [80, 70]], { width: 6, taper: 'end', minWidth: 0.4 }), 'accent'),
      fill(leaves, 'accent'),
      fill(steps, 'ink'),
      fill([rect(54.4, 198.4, 51.2, 3.2), rect(62.4, 190.4, 35.2, 3.2)], 'accent'),
      fill(petalsAt(80, 58, 8, 22, 9), 'ink'),
      fill(petalsAt(80, 58, 8, 20, 6.4), 'accent'),
      ...boss(80, 58, 7.5),
      fill(petal({ x: 80, y: 44, length: 14, width: 7 }), 'accent'),
    ];
  })(),
});

/** Mughal carnation: calyx, notched fan petals and two leaves; local base at origin pointing up. */
function carnation() {
  const fan = (len, width) => [-54, -27, 0, 27, 54].map((a) => petal({ x: 0, y: -22, length: len, width, angle: a, tip: 'notch', belly: 0.62 }));
  const calyx = mirrored([[0, -28], [9, -27], [11, -20], [6, -11], [3, -6, true], [0, -6, true]], 0);
  const leaves = (len, width) =>
    [-1, 1].map((side) => petal({ x: 0, y: -6, length: len, width, angle: side * 72, belly: 0.5 }));
  return {
    stem: rect(-1.6, -8, 3.2, 8),
    leavesInk: leaves(18, 8.4),
    leavesFill: leaves(15.6, 5.2),
    calyx,
    fanInk: fan(31, 15),
    fanAccent: fan(28.8, 12),
    veins: fan(19, 3.2),
  };
}

export const ajrakhCarnationRoundel = defineMotif({
  id: 'ajrakh-carnation-roundel',
  name: 'Carnation roundel',
  category: 'ajrakh',
  tags: ['carnation', 'roundel', 'gul', 'mughal', 'flower', 'medallion'],
  size: [200, 200],
  defaultColors: DYES.ajrakh,
  origin: 'Mughal carnations (gul) entered Ajrakh through court textiles; four of them turn around a star.',
  shapes: (() => {
    const c = carnation();
    const at = (part) => [45, 135, 225, 315].map((a) => place(part, ...polar(100, 100, 20, a), a));
    const rosettes = [0, 90, 180, 270].map((a) => polar(100, 100, 58, a));
    const starPts = starPoints(100, 100, 8, 21, compoundStarInner(21, 8));
    return [
      fill(circle(100, 100, 97), 'ink'),
      fill(circle(100, 100, 94.6), 'accent'),
      fill(circle(100, 100, 92.2), 'secondary'),
      fill(dotsOnCircle(100, 100, 86, 44, 2), 'accent'),
      fill(circle(100, 100, 80), 'ink'),
      fill(circle(100, 100, 77.6), 'accent'),
      fill(circle(100, 100, 75.2), 'primary'),
      fill(at(c.stem), 'accent'),
      fill(at(c.leavesInk), 'ink'),
      fill(at(c.leavesFill), 'secondary'),
      fill(at(c.calyx), 'ink'),
      fill(at(c.fanInk), 'ink'),
      fill(at(c.fanAccent), 'accent'),
      fill(at(c.veins), 'secondary'),
      ...rosettes.flatMap(([x, y]) => [
        fill(petalsAt(x, y, 6, 11, 6.6, 0, 'round'), 'accent'),
        fill(circle(x, y, 3), 'ink'),
      ]),
      ...layered((d) => insetPolygon(starPts, d), [...RESIST, ['secondary', 4.4]]),
      ...boss(100, 100, 6),
    ];
  })(),
});

export const ajrakhDiamondMedallion = defineMotif({
  id: 'ajrakh-diamond-medallion',
  name: 'Diamond medallion',
  category: 'ajrakh',
  tags: ['diamond', 'lozenge', 'medallion', 'frame', 'archive-01', 'plum'],
  size: [200, 200],
  defaultColors: DYES.ajrakh,
  origin: 'Nested lozenges with a rosette heart: the medallion of Print Archive 01 and the Plum Monochrome blouse.',
  shapes: (() => {
    const pts = [
      [100, 2],
      [198, 100],
      [100, 198],
      [2, 100],
    ];
    const buds = [0, 90, 180, 270].map((a) => petal({ x: polar(100, 100, 44, a)[0], y: polar(100, 100, 44, a)[1], length: 17, width: 9, angle: a }));
    const sideDots = [45, 135, 225, 315].map((a) => polar(100, 100, 37, a));
    return [
      ...layered((d) => insetPolygon(pts, d), [...RESIST, ['primary', 4.8]]),
      fill(dotsAlong(insetPolygon(pts, 12), 52, 1.9), 'accent'),
      ...layered((d) => insetPolygon(pts, d), [
        ['ink', 19],
        ['accent', 21.4],
        ['secondary', 23.8],
      ]),
      fill(buds, 'accent'),
      fill(sideDots.map(([x, y]) => circle(x, y, 3.4)), 'accent'),
      ...layered((d) => insetPolygon(pts, d), [
        ['ink', 42],
        ['accent', 44.4],
        ['primary', 46.8],
      ]),
      fill(petalsAt(100, 100, 8, 26, 10.5), 'accent'),
      fill(petalsAt(100, 100, 8, 21, 4.6), 'secondary'),
      ...boss(100, 100, 7),
    ];
  })(),
});

export const ajrakhPhoolCross = defineMotif({
  id: 'ajrakh-phool-cross',
  name: 'Phool cross',
  category: 'ajrakh',
  tags: ['phool', 'flower', 'cross', 'chevron', 'filler', 'archive-04'],
  size: [120, 120],
  defaultColors: { primary: '#f39a1e', secondary: '#f6c33a', accent: '#fff2d6', ink: '#d62a3d' },
  origin: 'A four-petal phool ringed by chevrons; the small filler between the stars of Print Archive 04.',
  shapes: (() => {
    const chevron = (a) =>
      polygon([
        polar(60, 60, 41, a - 17),
        polar(60, 60, 55, a),
        polar(60, 60, 41, a + 17),
        polar(60, 60, 37, a + 12),
        polar(60, 60, 48.5, a),
        polar(60, 60, 37, a - 12),
      ]);
    return [
      fill([0, 90, 180, 270].map(chevron), 'secondary'),
      fill(petalsAt(60, 60, 4, 30, 19, 0, 'round'), 'ink'),
      fill(petalsAt(60, 60, 4, 27.5, 15, 0, 'round'), 'primary'),
      fill(petalsAt(60, 60, 4, 17, 4, 0), 'secondary'),
      fill(dotsOnCircle(60, 60, 25, 4, 3.2, 45), 'primary'),
      fill(circle(60, 60, 8), 'ink'),
      fill(circle(60, 60, 4.4), 'accent'),
    ];
  })(),
});
