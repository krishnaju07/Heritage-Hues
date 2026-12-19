/* Floral blooms: marigold, daisy medallion, hibiscus, bloom roundel, buti, star medallion. */
import {
  DYES,
  circle,
  compoundStarInner,
  defineMotif,
  diamond,
  dotsOnCircle,
  fill,
  inked,
  insetPolygon,
  line,
  mirrored,
  petal,
  petalRing,
  place,
  polar,
  starPoints,
  stroke,
} from '../_build/index.js';

const HAIR = 0.8;

export const floralMarigold = defineMotif({
  id: 'floral-marigold',
  name: 'Marigold',
  category: 'floral',
  tags: ['marigold', 'genda', 'flower', 'festive', 'garland', 'bloom'],
  size: [200, 200],
  defaultColors: { primary: '#e8781e', secondary: '#8a3b12', accent: '#f4b528', ink: '#5a2a10' },
  origin: 'Genda phool, the garland flower of every Indian festival, drawn as frilled rings of petals.',
  shapes: [
    inked(petalRing({ x: 100, y: 100, count: 22, length: 54, width: 20, base: 42, tip: 'notch', belly: 0.6 }), 'primary', HAIR),
    inked(petalRing({ x: 100, y: 100, count: 18, length: 50, width: 19, base: 28, offset: 10, tip: 'notch', belly: 0.6 }), 'accent', HAIR),
    inked(petalRing({ x: 100, y: 100, count: 14, length: 40, width: 16, base: 16, offset: 5, tip: 'notch', belly: 0.6 }), 'primary', HAIR),
    inked(petalRing({ x: 100, y: 100, count: 10, length: 26, width: 13, base: 6, offset: 18, tip: 'notch', belly: 0.6 }), 'accent', HAIR),
    line(petalRing({ x: 100, y: 100, count: 22, length: 30, width: 2, base: 58 }), 'ink', 0.6, { opacity: 0.5 }),
    line(petalRing({ x: 100, y: 100, count: 18, length: 28, width: 2, base: 38, offset: 10 }), 'ink', 0.6, { opacity: 0.45 }),
    inked(circle(100, 100, 11), 'secondary', HAIR),
    fill(dotsOnCircle(100, 100, 6, 7, 1.3), 'accent'),
  ],
});

/** Seed dots in a sunflower (golden-angle) spiral. */
function seeds(cx, cy, radius, count, dot) {
  return Array.from({ length: count }, (_, i) => {
    const r = radius * Math.sqrt((i + 0.5) / count);
    const a = i * 137.508;
    return circle(...polar(cx, cy, r, a), dot);
  });
}

export const floralDaisyMedallion = defineMotif({
  id: 'floral-daisy-medallion',
  name: 'Daisy medallion',
  category: 'floral',
  tags: ['daisy', 'medallion', 'roundel', 'white flower', 'archive-05', 'bloom'],
  size: [200, 200],
  defaultColors: { primary: '#f7f3ea', secondary: '#2a6fb0', accent: '#f2c230', ink: '#1d3a5a' },
  origin: 'A white daisy ringed in blue, as embroidered in the medallion of Print Archive 05.',
  shapes: [
    line(circle(100, 100, 95), 'secondary', 2),
    fill(dotsOnCircle(100, 100, 88, 48, 1.7), 'accent'),
    line(circle(100, 100, 82), 'secondary', 0.9),
    fill(petalRing({ x: 100, y: 100, count: 24, length: 76, width: 13, tip: 'round', belly: 0.62 }), 'primary', { stroke: 'secondary', strokeWidth: 1.2 }),
    fill(petalRing({ x: 100, y: 100, count: 16, length: 46, width: 10, offset: 7.5, tip: 'round', belly: 0.62 }), 'primary', { stroke: 'secondary', strokeWidth: 0.9 }),
    line(petalRing({ x: 100, y: 100, count: 24, length: 30, width: 2, base: 36 }), 'secondary', 0.6, { opacity: 0.6 }),
    fill(circle(100, 100, 24), 'secondary'),
    fill(circle(100, 100, 21), 'accent'),
    fill(seeds(100, 100, 18, 55, 1.15), 'ink'),
  ],
});

/** One hibiscus petal: a broad fan with a frilled rim, local base at origin pointing up. */
function hibiscusPetal(length, width) {
  const w = width / 2;
  const half = [
    [0, -length * 0.93],
    [w * 0.3, -length * 1.0],
    [w * 0.55, -length * 0.95],
    [w * 0.8, -length * 0.97],
    [w, -length * 0.82],
    [w * 0.94, -length * 0.58],
    [w * 0.55, -length * 0.26],
    [w * 0.1, -length * 0.03],
    [0, 0, true],
  ];
  return mirrored(half);
}

export const floralHibiscus = defineMotif({
  id: 'floral-hibiscus',
  name: 'Hibiscus',
  category: 'floral',
  tags: ['hibiscus', 'gudhal', 'japa', 'flower', 'tropical', 'bloom'],
  size: [200, 200],
  defaultColors: { primary: '#d8323c', secondary: '#7a1020', accent: '#f2c230', ink: '#4a1010' },
  origin: 'Japa kusum, the red hibiscus offered to Kali, with its long staminal column.',
  shapes: (() => {
    const c = [96, 104];
    const petals = [0, 72, 144, 216, 288].map((a) => place(hibiscusPetal(82, 78), ...c, a + 18));
    const veins = [0, 72, 144, 216, 288].flatMap((a) =>
      [-16, -6, 6, 16].map((d) => place(stroke([[0, -8], [d * 0.6, -40], [d, -70]], { width: 1.2, taper: 'end' }), ...c, a + 18)),
    );
    const column = stroke([c, [124, 80], [150, 50]], { width: 5, taper: 'none' });
    return [
      inked(petals, 'primary', 1),
      fill(veins, 'secondary', { opacity: 0.55 }),
      fill(circle(...c, 18), 'secondary'),
      fill(column, 'accent', { stroke: 'ink', strokeWidth: HAIR }),
      fill(dotsOnCircle(146, 54, 10, 10, 2.2), 'accent'),
      fill(dotsOnCircle(155, 45, 5, 5, 2.2), 'secondary'),
    ];
  })(),
});

export const floralBloomRoundel = defineMotif({
  id: 'floral-bloom-roundel',
  name: 'Bloom roundel',
  category: 'floral',
  tags: ['roundel', 'bloom', 'medallion', 'rosette', 'mughal', 'flower'],
  size: [200, 200],
  defaultColors: DYES.floral,
  origin: 'A Mughal court rosette: an eight-petal bloom inside a wreath of leaves and buds.',
  shapes: [
    inked(petalRing({ x: 100, y: 100, count: 12, length: 26, width: 12, base: 70 }), 'secondary', HAIR),
    inked(petalRing({ x: 100, y: 100, count: 12, length: 18, width: 10, base: 72, offset: 15, tip: 'round' }), 'accent', HAIR),
    fill(dotsOnCircle(100, 100, 64, 36, 1.4), 'ink'),
    inked(petalRing({ x: 100, y: 100, count: 8, length: 60, width: 36, tip: 'round', belly: 0.58 }), 'primary', 1),
    inked(petalRing({ x: 100, y: 100, count: 8, length: 42, width: 24, offset: 22.5, tip: 'round', belly: 0.58 }), 'accent', 1),
    line(petalRing({ x: 100, y: 100, count: 8, length: 46, width: 6 }), 'ink', 0.7, { opacity: 0.7 }),
    inked(circle(100, 100, 15), 'secondary', 1),
    fill(dotsOnCircle(100, 100, 9, 8, 1.6), 'accent'),
    fill(circle(100, 100, 3.6), 'ink'),
  ],
});

export const floralButi = defineMotif({
  id: 'floral-buti',
  name: 'Buti blossom',
  category: 'floral',
  tags: ['buti', 'small flower', 'filler', 'scatter', 'sanganeri', 'phool'],
  size: [100, 100],
  defaultColors: { primary: '#e06a2a', secondary: '#4d6b3a', accent: '#f4c54a', ink: '#5a2414' },
  origin: 'Buti, the small scattered flower of Sanganer and Bagru prints, spaced across a plain field.',
  shapes: [
    inked(petalRing({ x: 50, y: 50, count: 2, length: 30, width: 12, offset: 150 }), 'secondary', HAIR),
    inked(petalRing({ x: 50, y: 50, count: 5, length: 34, width: 25, tip: 'round', belly: 0.62 }), 'primary', 1),
    line(petalRing({ x: 50, y: 50, count: 5, length: 22, width: 3 }), 'ink', 0.7, { opacity: 0.7 }),
    inked(circle(50, 50, 8), 'accent', HAIR),
    fill(circle(50, 50, 2.6), 'ink'),
  ],
});

/**
 * Embroidered C-scroll pair cradling the daisy on diagonal `a`. Drawn in a local frame where the
 * diagonal points up (daisy at 0, -84), as one continuous curve that winds into a volute.
 */
const SCROLL = [[22, -56], [34, -72], [38, -92], [31, -108], [19, -115], [9, -110], [9, -101], [16, -100]];
function scrollPair(cx, cy, a) {
  return [1, -1].map((side) =>
    place(stroke(SCROLL.map(([x, y]) => [x * side, y]), { width: 5.6, taper: 'end', minWidth: 0.3 }), cx, cy, a),
  );
}

export const floralStarMedallion = defineMotif({
  id: 'floral-star-medallion',
  name: 'Star medallion',
  category: 'floral',
  tags: ['star', 'medallion', 'embroidery', 'daisy', 'scroll', 'archive-05', 'mehfil'],
  size: [240, 240],
  defaultColors: { primary: '#f6d21c', secondary: '#1f73b8', accent: '#e0262c', ink: '#f6f2ea' },
  origin: 'The embroidered star medallion of Print Archive 05 and the Mehfil Bloom kurta: star, scrolls, daisies.',
  shapes: (() => {
    const c = 120;
    const starPts = starPoints(c, c, 8, 66, compoundStarInner(66, 8));
    const diagonals = [45, 135, 225, 315];
    const cardinals = [0, 90, 180, 270];
    return [
      fill(diagonals.flatMap((a) => scrollPair(c, c, a)), 'secondary'),
      fill(insetPolygon(starPts, 0), 'primary'),
      fill(insetPolygon(starPts, 6), 'secondary', { opacity: 0.18 }),
      fill(insetPolygon(starPts, 9), 'primary'),
      fill(circle(c, c, 34), 'secondary', { opacity: 0.55 }),
      fill(petalRing({ x: c, y: c, count: 8, length: 30, width: 12, offset: 22.5 }), 'secondary'),
      fill(petalRing({ x: c, y: c, count: 8, length: 20, width: 5, offset: 22.5 }), 'primary', { opacity: 0.65 }),
      fill(circle(c, c, 6), 'secondary'),
      fill(circle(c, c, 2.6), 'primary'),
      ...diagonals.flatMap((a) => {
        const [x, y] = polar(c, c, 84, a);
        return [
          fill(circle(x, y, 18), 'secondary'),
          fill(petalRing({ x, y, count: 10, length: 16, width: 7, tip: 'round', belly: 0.6 }), 'ink'),
          fill(circle(x, y, 5), 'primary'),
        ];
      }),
      ...cardinals.flatMap((a) => {
        const [x, y] = polar(c, c, 84, a);
        const [lx, ly] = polar(c, c, 104, a);
        const [dx, dy] = polar(c, c, 114, a);
        return [
          fill(petalRing({ x, y, count: 8, length: 15, width: 8.5, tip: 'round', belly: 0.6 }), 'accent'),
          fill(circle(x, y, 4.2), 'primary'),
          fill(diamondAt(lx, ly, a), 'primary', { opacity: 0.85 }),
          line(diamond(dx, dy, 5, 5), 'primary', 1.1, { opacity: 0.7 }),
        ];
      }),
    ];
  })(),
});

/** Small pointed leaf lozenge oriented along the medallion axis `a`. */
function diamondAt(x, y, a) {
  return petal({ x: polar(x, y, 7, a + 180)[0], y: polar(x, y, 7, a + 180)[1], length: 14, width: 7, angle: a, belly: 0.5 });
}
