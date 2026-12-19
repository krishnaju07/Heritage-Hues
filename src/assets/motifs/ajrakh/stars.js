/*
 * Ajrakh star and rosette family. Ajrakh is resist block printing (Sindh, Kutch, Barmer): colour
 * fields in madder and indigo are separated by crisp black outlines and fine ivory resist lines, so
 * most shapes here are the same figure drawn at three insets (ink → accent → colour).
 */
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
  lobed,
  petal,
  petalRing,
  polar,
  regularPolygonPoints,
  scale,
  star,
  starPoints,
} from '../_build/index.js';

const C = 100;
const RESIST = [
  ['ink', 0],
  ['accent', 2.4],
];

/** n petals around (C, C). */
const petals = (count, length, width, options = {}) => petalRing({ x: C, y: C, count, length, width, ...options });

/** Ink / accent / colour centre boss shared by the star family. */
const boss = (r, colour = 'primary') => [
  fill(circle(C, C, r), 'ink'),
  fill(circle(C, C, r * 0.72), 'accent'),
  fill(circle(C, C, r * 0.42), colour),
];

export const ajrakhEightPointStar = defineMotif({
  id: 'ajrakh-eight-point-star',
  name: 'Eight-point star',
  category: 'ajrakh',
  tags: ['star', 'tara', 'geometric', 'octagram', 'resist', 'sindh'],
  size: [200, 200],
  defaultColors: DYES.ajrakh,
  origin: 'The tara, two interlaced squares, is the commonest star block of Sindhi and Kutchi Ajrakh.',
  shapes: (() => {
    const outer = starPoints(C, C, 8, 96, compoundStarInner(96, 8));
    const inner = starPoints(C, C, 8, 57, compoundStarInner(57, 8));
    return [
      ...layered((d) => insetPolygon(outer, d), [...RESIST, ['primary', 4.8]]),
      fill(dotsAlong(insetPolygon(outer, 12.5), 64, 1.9), 'accent'),
      ...layered((d) => insetPolygon(inner, d), [...RESIST, ['secondary', 4.6]]),
      fill(petals(8, 36, 13), 'accent'),
      fill(petals(8, 31, 7.5), 'primary'),
      fill(dotsOnCircle(C, C, 31, 8, 2.1, 22.5), 'accent'),
      ...boss(10),
    ];
  })(),
});

export const ajrakhRosette = defineMotif({
  id: 'ajrakh-rosette',
  name: 'Rosette',
  category: 'ajrakh',
  tags: ['rosette', 'flower', 'roundel', 'phool', 'circle', 'resist'],
  size: [200, 200],
  defaultColors: DYES.ajrakh,
  origin: 'Sixteen-scallop rosettes sit at the crossings of the jaal; printed with a separate block per colour.',
  shapes: (() => {
    const scallop = lobed(C, C, 16, 61, 13.4);
    return [
      fill(circle(C, C, 97), 'ink'),
      fill(circle(C, C, 94.6), 'accent'),
      fill(circle(C, C, 92.2), 'primary'),
      fill(dotsOnCircle(C, C, 85.4, 40, 2.3), 'accent'),
      fill(circle(C, C, 79), 'ink'),
      fill(circle(C, C, 76.6), 'accent'),
      fill(circle(C, C, 74.4), 'secondary'),
      fill(scallop, 'ink'),
      fill(scale(scallop, 0.965, 0.965, C, C), 'accent'),
      fill(scale(scallop, 0.93, 0.93, C, C), 'primary'),
      fill(dotsOnCircle(C, C, 64, 16, 2.6), 'accent'),
      fill(circle(C, C, 54), 'ink'),
      fill(circle(C, C, 51.8), 'accent'),
      fill(circle(C, C, 49.6), 'secondary'),
      fill(petals(8, 47, 21), 'ink'),
      fill(petals(8, 44.6, 17.4), 'accent'),
      fill(petals(8, 42.2, 13.8), 'primary'),
      fill(petals(8, 30, 4.4), 'accent'),
      fill(dotsOnCircle(C, C, 41, 8, 2.2, 22.5), 'accent'),
      ...boss(14),
    ];
  })(),
});

export const ajrakhHexagram = defineMotif({
  id: 'ajrakh-hexagram',
  name: 'Hexagram',
  category: 'ajrakh',
  tags: ['hexagram', 'star', 'six-point', 'geometric', 'resist'],
  size: [200, 200],
  defaultColors: DYES.ajrakh,
  origin: 'Six-point stars of two interlaced triangles recur in Ajrakh borders and in Sindhi tile work.',
  shapes: (() => {
    const outer = starPoints(C, C, 6, 97, 97 / Math.sqrt(3));
    const hex = regularPolygonPoints(C, C, 6, 48, 30);
    const up = regularPolygonPoints(C, C, 3, 97, 0);
    const down = regularPolygonPoints(C, C, 3, 97, 180);
    return [
      ...layered((d) => insetPolygon(outer, d), [...RESIST, ['primary', 4.8]]),
      fill([insetPolygon(up, 9), insetPolygon(up, 11.2)], 'accent', { fillRule: 'evenodd', opacity: 0.9 }),
      fill([insetPolygon(down, 9), insetPolygon(down, 11.2)], 'accent', { fillRule: 'evenodd', opacity: 0.9 }),
      ...Array.from({ length: 6 }, (_, i) => fill(circle(...polar(C, C, 72, i * 60), 4.2), 'accent')),
      ...layered((d) => insetPolygon(hex, d), [...RESIST, ['secondary', 4.6]]),
      fill(petals(6, 34, 14, { offset: 30 }), 'accent'),
      fill(petals(6, 29, 7, { offset: 30 }), 'primary'),
      fill(dotsOnCircle(C, C, 30, 6, 2.1), 'accent'),
      ...boss(9),
    ];
  })(),
});

export const ajrakhQuatrefoil = defineMotif({
  id: 'ajrakh-quatrefoil',
  name: 'Quatrefoil',
  category: 'ajrakh',
  tags: ['quatrefoil', 'four-lobed', 'chaukor', 'flower', 'resist'],
  size: [200, 200],
  defaultColors: DYES.ajrakh,
  origin: 'Four-lobed medallions echo the stepwells and jaali screens of Gujarat; a staple Ajrakh filler.',
  shapes: (() => {
    const outer = lobed(C, C, 4, 43, 50);
    const inner = lobed(C, C, 4, 27, 31);
    const tips = Array.from({ length: 4 }, (_, i) => petal({ x: C, y: C, length: 98, width: 30, angle: 45 + i * 90, belly: 0.72 }));
    const tipsInner = Array.from({ length: 4 }, (_, i) => petal({ x: C, y: C, length: 92, width: 17, angle: 45 + i * 90, belly: 0.74 }));
    return [
      fill(tips, 'ink'),
      fill(tipsInner, 'secondary'),
      fill(outer, 'ink'),
      fill(scale(outer, 0.97, 0.97, C, C), 'accent'),
      fill(scale(outer, 0.94, 0.94, C, C), 'primary'),
      fill(Array.from({ length: 4 }, (_, i) => dotsAlongArc(i * 90)).flat(), 'accent'),
      fill(inner, 'ink'),
      fill(scale(inner, 0.95, 0.95, C, C), 'accent'),
      fill(scale(inner, 0.9, 0.9, C, C), 'secondary'),
      fill(petals(4, 30, 15), 'accent'),
      fill(petals(4, 26, 8), 'primary'),
      fill(petals(4, 20, 6, { offset: 45 }), 'accent'),
      ...boss(8),
    ];
  })(),
});

/** Dot row following the outer edge of one quatrefoil lobe. */
function dotsAlongArc(degrees) {
  const [lx, ly] = polar(C, C, 43, degrees);
  return Array.from({ length: 9 }, (_, i) => {
    const a = degrees - 70 + i * 17.5;
    return circle(...polar(lx, ly, 40, a), 1.9);
  });
}

export const ajrakhTrefoil = defineMotif({
  id: 'ajrakh-trefoil',
  name: 'Trefoil',
  category: 'ajrakh',
  tags: ['trefoil', 'cloud', 'three-lobed', 'mohenjo-daro', 'resist'],
  size: [200, 196],
  defaultColors: DYES.ajrakh,
  origin: 'The trefoil on the robe of the Mohenjo-daro "priest-king" is read as the ancestor of Ajrakh.',
  shapes: (() => {
    const cy = 106;
    const outer = lobed(C, cy, 3, 38, 52);
    const lobeCentres = [0, 120, 240].map((a) => polar(C, cy, 40, a));
    return [
      fill(outer, 'ink'),
      fill(scale(outer, 0.97, 0.97, C, cy), 'accent'),
      fill(scale(outer, 0.94, 0.94, C, cy), 'primary'),
      ...lobeCentres.flatMap(([x, y]) => [
        fill(dotsOnCircle(x, y, 33, 18, 1.9), 'accent'),
        fill(circle(x, y, 25), 'ink'),
        fill(circle(x, y, 22.6), 'accent'),
        fill(circle(x, y, 20.2), 'secondary'),
        fill(dotsOnCircle(x, y, 13, 8, 2.1), 'accent'),
        fill(circle(x, y, 6.5), 'ink'),
        fill(circle(x, y, 3.4), 'accent'),
      ]),
      fill(star(C, cy, 3, 16, 7, 60), 'ink'),
      fill(circle(C, cy, 4.2), 'accent'),
    ];
  })(),
});

export const ajrakhSunStar = defineMotif({
  id: 'ajrakh-sun-star',
  name: 'Sun star rosette',
  category: 'ajrakh',
  tags: ['star', 'sun', 'surya', 'rosette', 'zigzag', 'archive-04'],
  size: [200, 200],
  defaultColors: { primary: '#f6e027', secondary: '#c9d13a', accent: '#fff4ec', ink: '#d62a3d' },
  origin: 'A sixteen-ray surya star, the radiant rosette of Print Archive 04.',
  shapes: (() => {
    const rays = starPoints(C, C, 16, 98, 77);
    const zig = starPoints(C, C, 16, 86, 68);
    const sun = starPoints(C, C, 8, 64, 38, 11.25);
    const core = starPoints(C, C, 8, 50, 31);
    return [
      ...layered((d) => insetPolygon(rays, d), [['ink', 0], ['accent', 3]]),
      ...layered((d) => insetPolygon(zig, d), [['ink', 0], ['accent', 2.6]]),
      ...layered((d) => insetPolygon(sun, d), [['ink', 0], ['primary', 2.4]]),
      fill(insetPolygon(core, 0), 'secondary'),
      fill(insetPolygon(core, 4), 'primary'),
      fill(petals(8, 20, 9, { offset: 22.5 }), 'secondary'),
      fill(circle(C, C, 15), 'ink'),
      fill(circle(C, C, 9), 'primary'),
      fill(circle(C, C, 4.5), 'ink'),
    ];
  })(),
});
