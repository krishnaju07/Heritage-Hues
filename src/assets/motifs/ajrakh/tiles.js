/*
 * Ajrakh repeat tiles: square, seamless at spacing 0. Ornaments that sit on a tile edge are drawn
 * whole and centred on the edge; the raster clips at the viewBox and the neighbouring tile supplies
 * the other half, so lattices continue without seams.
 */
import {
  DYES,
  bar,
  circle,
  compoundStarInner,
  defineMotif,
  diamond,
  dotsAlong,
  dotsOnArc,
  dotsOnCircle,
  dotsOnLine,
  fill,
  insetPolygon,
  layered,
  line,
  petalRing,
  polar,
  polygon,
  rect,
  sector,
  starPoints,
} from '../_build/index.js';

const RESIST = [
  ['ink', 0],
  ['accent', 2.4],
];

const petalsAt = (x, y, count, length, width, offset = 0, tip = 'sharp') =>
  petalRing({ x, y, count, length, width, offset, tip });

/** Small layered eight-point star with a rosette heart. */
function smallStar(x, y, r, field = 'primary') {
  const pts = starPoints(x, y, 8, r, compoundStarInner(r, 8));
  return [
    ...layered((d) => insetPolygon(pts, d), [...RESIST, [field, 4.6]]),
    fill(petalsAt(x, y, 8, r * 0.52, r * 0.2), 'accent'),
    fill(circle(x, y, r * 0.18), 'ink'),
    fill(circle(x, y, r * 0.09), 'accent'),
  ];
}

export const ajrakhJaalLattice = defineMotif({
  id: 'ajrakh-jaal-lattice',
  name: 'Jaal lattice',
  category: 'ajrakh',
  tags: ['jaal', 'lattice', 'trellis', 'net', 'repeat', 'all-over'],
  size: [200, 200],
  tileable: true,
  defaultColors: DYES.ajrakh,
  origin: 'The jaal (net) divides Ajrakh cloth into diamonds, each cell holding a star; rosettes mark every crossing.',
  shapes: (() => {
    const nodes = [
      [100, 0],
      [200, 100],
      [100, 200],
      [0, 100],
    ];
    const edges = nodes.map((p, i) => [p, nodes[(i + 1) % 4]]);
    const stretched = ([a, b], by) => {
      const dx = (b[0] - a[0]) / 141.42;
      const dy = (b[1] - a[1]) / 141.42;
      return [
        [a[0] - dx * by, a[1] - dy * by],
        [b[0] + dx * by, b[1] + dy * by],
      ];
    };
    const bars = (w) => edges.map((e) => bar(...stretched(e, 12), w));
    const dotRows = edges.flatMap(([a, b]) =>
      [-1, 1].map((side) => {
        const nx = (-(b[1] - a[1]) / 141.42) * 15 * side;
        const ny = ((b[0] - a[0]) / 141.42) * 15 * side;
        const lerp = (t) => [a[0] + (b[0] - a[0]) * t + nx, a[1] + (b[1] - a[1]) * t + ny];
        return dotsOnLine(lerp(0.26), lerp(0.74), 7, 1.8);
      }),
    );
    const corners = [
      [0, 0],
      [200, 0],
      [0, 200],
      [200, 200],
      [100, 100],
    ];
    return [
      fill(bars(15), 'ink'),
      fill(bars(10.4), 'accent'),
      fill(bars(6), 'secondary'),
      fill(edges.flatMap(([a, b]) => dotsOnLine(a, b, 11, 1.25)), 'accent'),
      fill(dotRows, 'accent'),
      ...corners.flatMap(([x, y]) => smallStar(x, y, 33)),
      ...nodes.flatMap(([x, y]) => [
        fill(circle(x, y, 21), 'ink'),
        fill(circle(x, y, 18.6), 'accent'),
        fill(circle(x, y, 16.2), 'primary'),
        fill(petalsAt(x, y, 8, 14, 5.6, 22.5), 'accent'),
        fill(circle(x, y, 4.4), 'ink'),
        fill(circle(x, y, 2.1), 'accent'),
      ]),
    ];
  })(),
});

export const ajrakhDotGrid = defineMotif({
  id: 'ajrakh-dot-grid',
  name: 'Resist dot grid',
  category: 'ajrakh',
  tags: ['dots', 'bindi', 'grid', 'resist', 'filler', 'repeat', 'kharek'],
  size: [100, 100],
  tileable: true,
  defaultColors: { primary: '#1f2c55', secondary: '#a3262a', accent: '#a3262a', ink: '#f3ead8' },
  origin: 'Clusters of resist dots, pressed with a fine-pinned block, fill the ground between Ajrakh figures.',
  shapes: (() => {
    const clusters = [
      [50, 50],
      [0, 0],
      [100, 0],
      [0, 100],
      [100, 100],
    ];
    const mids = [
      [50, 0],
      [100, 50],
      [50, 100],
      [0, 50],
    ];
    return [
      fill(clusters.flatMap(([x, y]) => dotsOnCircle(x, y, 12.5, 8, 3.1)), 'primary'),
      fill(clusters.map(([x, y]) => circle(x, y, 5.2)), 'accent'),
      fill(clusters.map(([x, y]) => circle(x, y, 1.9)), 'ink'),
      fill(mids.flatMap(([x, y]) => [circle(x, y, 3.1), ...dotsOnCircle(x, y, 9, 4, 1.4, 45)]), 'secondary'),
    ];
  })(),
});

export const ajrakhChevron = defineMotif({
  id: 'ajrakh-chevron',
  name: 'Chevron',
  category: 'ajrakh',
  tags: ['chevron', 'zigzag', 'lehar', 'wave', 'stripe', 'repeat'],
  size: [200, 200],
  tileable: true,
  defaultColors: DYES.ajrakh,
  origin: 'Lehar (wave) chevrons, cut as long narrow blocks, run in bands along Ajrakh borders and turbans.',
  shapes: (() => {
    const amp = 15;
    const zigY = (x, yc) => yc + amp * (Math.abs((((x % 100) + 100) % 100) - 50) / 25 - 1);
    const xs = [-25, 0, 50, 100, 150, 200, 225];
    const band = (yc, hw) =>
      polygon([...xs.map((x) => [x, zigY(x, yc) - hw]), ...[...xs].reverse().map((x) => [x, zigY(x, yc) + hw])]);
    const centreLine = (yc) => polygon(xs.map((x) => [x, zigY(x, yc)]), false);
    const shapes = [];
    for (let k = -1; k <= 4; k += 1) {
      const yc = 25 + 50 * k;
      const colour = k % 2 === 0 ? 'primary' : 'secondary';
      shapes.push(fill(band(yc, 13.5), 'ink'), fill(band(yc, 11), 'accent'), fill(band(yc, 8.6), colour));
      shapes.push(fill(dotsAlong(centreLine(yc), 29, 1.7, { from: 0.1, to: 0.9 }), 'accent'));
      shapes.push(line(centreLine(yc + 25), 'ink', 1.1));
    }
    return shapes;
  })(),
});

/** Stepped merlon outline: `steps` terraces from baseY up to topY. */
function merlonPoints(cx, baseY, topY, halfBase, halfTop, steps) {
  const h = (baseY - topY) / steps;
  const hw = (i) => halfBase - (i * (halfBase - halfTop)) / (steps - 1);
  const left = [];
  for (let i = 0; i < steps; i += 1) left.push([cx - hw(i), baseY - i * h], [cx - hw(i), baseY - (i + 1) * h]);
  const right = left.map(([x, y]) => [2 * cx - x, y]).reverse();
  return [...left, ...right];
}

export const ajrakhKangura = defineMotif({
  id: 'ajrakh-kangura',
  name: 'Kangura battlement',
  category: 'ajrakh',
  tags: ['kangura', 'battlement', 'merlon', 'border', 'stepped', 'repeat'],
  size: [120, 120],
  tileable: true,
  defaultColors: DYES.ajrakh,
  origin: 'Kangura, the stepped battlements of fort walls, edge Ajrakh borders as a row of terraced merlons.',
  shapes: (() => {
    const outer = merlonPoints(60, 94, 22, 46, 10, 4);
    const inner = merlonPoints(60, 88, 44, 28, 7, 3);
    return [
      ...layered((d) => insetPolygon(outer, d), [...RESIST, ['secondary', 4.6]]),
      ...layered((d) => insetPolygon(inner, d), [...RESIST, ['primary', 4.4]]),
      fill(dotsOnLine([24, 84], [96, 84], 9, 1.6), 'accent'),
      fill(circle(60, 13, 8), 'ink'),
      fill(circle(60, 13, 5.6), 'accent'),
      fill(circle(60, 13, 3.2), 'primary'),
      ...layered((d) => rect(-10 + d, 92 + d, 140 - 2 * d, 28 - 2 * d), [...RESIST, ['primary', 4.8]]),
      fill(dotsOnLine([-4, 106], [124, 106], 17, 1.9), 'accent'),
      ...[0, 120].flatMap((x) => [fill(diamond(x, 62, 9, 15), 'ink'), fill(diamond(x, 62, 5.6, 10.4), 'primary')]),
    ];
  })(),
});

export const ajrakhStarInSquare = defineMotif({
  id: 'ajrakh-star-in-square',
  name: 'Star in square',
  category: 'ajrakh',
  tags: ['star', 'square', 'tile', 'chaukor', 'frame', 'repeat'],
  size: [200, 200],
  tileable: true,
  defaultColors: DYES.ajrakh,
  origin: 'A framed star tile; repeated edge to edge it builds the chequered field of a classic Ajrakh shawl.',
  shapes: (() => {
    const box = (d) => rect(d, d, 200 - 2 * d, 200 - 2 * d);
    const starPts = starPoints(100, 100, 8, 64, compoundStarInner(64, 8));
    const corners = [
      [25, 25, 90],
      [175, 25, 180],
      [175, 175, 270],
      [25, 175, 0],
    ];
    return [
      ...layered(box, [...RESIST, ['secondary', 4.8]]),
      fill(dotsAlong(box(12.6), 48, 1.9), 'accent'),
      ...layered(box, [
        ['ink', 20],
        ['accent', 22.4],
        ['primary', 24.8],
      ]),
      ...corners.flatMap(([x, y, a]) => [
        fill(sector(x, y, 28, 0, a, a + 90), 'ink'),
        fill(sector(x, y, 25.6, 0, a, a + 90), 'accent'),
        fill(sector(x, y, 23.2, 0, a, a + 90), 'secondary'),
        fill(dotsOnArc(x, y, 16, a + 12, a + 78, 5, 1.5), 'accent'),
      ]),
      ...layered((d) => insetPolygon(starPts, d), [...RESIST, ['secondary', 4.8]]),
      fill(dotsAlong(insetPolygon(starPts, 11.5), 48, 1.8), 'accent'),
      ...smallStar(100, 100, 34),
    ];
  })(),
});

export const ajrakhStarTile = defineMotif({
  id: 'ajrakh-star-tile',
  name: 'Star and cross tile',
  category: 'ajrakh',
  tags: ['star', 'cross', 'tile', 'geometric', 'multicolour', 'repeat', 'archive-06'],
  size: [200, 200],
  tileable: true,
  defaultColors: { primary: '#b81f6c', secondary: '#4a86b8', accent: '#d8243a', ink: '#3a1420' },
  origin: 'Star-and-cross tiling shared by Ajrakh blocks and Sindhi glazed tiles; the field of Print Archive 06.',
  shapes: (() => {
    const pts = starPoints(100, 100, 8, 74, compoundStarInner(74, 8));
    const mids = [
      [100, 0, 0],
      [200, 100, 90],
      [100, 200, 0],
      [0, 100, 90],
    ];
    const bowTie = (x, y, a) => {
      const along = a === 0 ? [0, 1] : [1, 0];
      const across = a === 0 ? [1, 0] : [0, 1];
      const tri = (dir) =>
        polygon([
          [x, y],
          [x + along[0] * 26 * dir + across[0] * 15, y + along[1] * 26 * dir + across[1] * 15],
          [x + along[0] * 26 * dir - across[0] * 15, y + along[1] * 26 * dir - across[1] * 15],
        ]);
      return [tri(1), tri(-1)];
    };
    /** Chevron on an axis of a junction, pointing back at it: the red cross lattice of Archive 06. */
    const chevron = ([jx, jy], a) =>
      polygon([
        polar(jx, jy, 40, a - 14),
        polar(jx, jy, 26, a),
        polar(jx, jy, 40, a + 14),
        polar(jx, jy, 46, a + 9),
        polar(jx, jy, 34, a),
        polar(jx, jy, 46, a - 9),
      ]);
    const junctions = [
      [0, 0],
      [200, 0],
      [0, 200],
      [200, 200],
    ];
    return [
      fill(insetPolygon(pts, 0), 'ink'),
      fill(insetPolygon(pts, 1.4), 'secondary'),
      fill(insetPolygon(pts, 9.6), 'ink'),
      fill(insetPolygon(pts, 11), 'primary'),
      fill(petalsAt(100, 100, 8, 34, 9, 22.5), 'accent'),
      line(
        Array.from({ length: 8 }, (_, i) => {
          const a = ((i * 45 - 90) * Math.PI) / 180;
          return polygon(
            [
              [100 + 8 * Math.cos(a), 100 + 8 * Math.sin(a)],
              [100 + 40 * Math.cos(a), 100 + 40 * Math.sin(a)],
            ],
            false,
          );
        }),
        'ink',
        1.6,
      ),
      fill(circle(100, 100, 9), 'ink'),
      fill(circle(100, 100, 5), 'accent'),
      ...mids.flatMap(([x, y, a]) => [fill(bowTie(x, y, a), 'accent')]),
      fill(junctions.flatMap((j) => [0, 90, 180, 270].map((a) => chevron(j, a))), 'accent'),
      ...junctions.flatMap(([x, y]) => [
        fill(petalsAt(x, y, 8, 21, 8.4, 0, 'round'), 'accent'),
        fill(circle(x, y, 7.4), 'ink'),
        fill(circle(x, y, 4.6), 'primary'),
      ]),
    ];
  })(),
});
