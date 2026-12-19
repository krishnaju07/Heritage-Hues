/*
 * Geometric basics for tailoring prints. All repeat tiles are square and seamless at spacing 0:
 * anything that crosses a tile edge is drawn whole and completed by the neighbouring tile.
 */
import {
  DYES,
  bar,
  circle,
  defineMotif,
  diamond,
  dotsOnLine,
  fill,
  line,
  petalRing,
  polygon,
  rect,
  contour,
  curveTo,
} from '../_build/index.js';

/** Zigzag polyline across [-period/2, width + period/2] with peaks every period / 2. */
function zigzag(y, amp, period, width) {
  const pts = [];
  for (let x = -period / 2; x <= width + period / 2; x += period / 2) {
    pts.push([x, y + (Math.round(x / (period / 2)) % 2 === 0 ? -amp : amp)]);
  }
  return pts;
}

/** Zigzag band of half-thickness hw as a polygon. */
const zigzagBand = (y, amp, period, width, hw) => {
  const top = zigzag(y - hw, amp, period, width);
  const bottom = zigzag(y + hw, amp, period, width).reverse();
  return polygon([...top, ...bottom]);
};

export const geometricDiamondLattice = defineMotif({
  id: 'geometric-diamond-lattice',
  name: 'Diamond lattice',
  category: 'geometric',
  tags: ['diamond', 'lattice', 'trellis', 'harlequin', 'repeat', 'tailoring'],
  size: [100, 100],
  tileable: true,
  defaultColors: DYES.geometric,
  origin: 'A trellis of diagonal bars, the jaali of Mughal screens reduced to a crisp tailoring grid.',
  shapes: (() => {
    // Bars clipped to the tile plus a 10-unit margin, so every crossing is complete at the edges.
    const span = (lo, hi) => [Math.max(-10, lo), Math.min(110, hi)];
    const diagonals = [-100, 0, 100].map((k) => {
      const [a, b] = span(k - 10, k + 110);
      return [[a, a - k], [b, b - k]];
    });
    const anti = [0, 100, 200].map((k) => {
      const [a, b] = span(k - 110, k + 10);
      return [[a, k - a], [b, k - b]];
    });
    const lines = [...diagonals, ...anti];
    const nodes = [[0, 0], [100, 0], [0, 100], [100, 100], [50, 50]];
    const cells = [[50, 0], [100, 50], [50, 100], [0, 50]];
    return [
      fill(lines.map(([a, b]) => bar(a, b, 7)), 'primary'),
      fill(lines.map(([a, b]) => bar(a, b, 1.4)), 'accent'),
      fill(cells.map(([x, y]) => diamond(x, y, 9, 9)), 'secondary'),
      fill(nodes.map(([x, y]) => circle(x, y, 6.5)), 'accent'),
      fill(nodes.map(([x, y]) => circle(x, y, 2.4)), 'ink'),
    ];
  })(),
});

export const geometricChevronStripe = defineMotif({
  id: 'geometric-chevron-stripe',
  name: 'Chevron stripe',
  category: 'geometric',
  tags: ['chevron', 'stripe', 'zigzag', 'herringbone', 'repeat', 'tailoring'],
  size: [120, 120],
  tileable: true,
  defaultColors: DYES.geometric,
  origin: 'Stacked chevrons in three dyes, a woven-looking stripe for structured tailoring.',
  shapes: (() => {
    const slots = ['primary', 'accent', 'secondary'];
    const shapes = [];
    for (let k = -1; k <= 3; k += 1) {
      const slot = slots[((k % 3) + 3) % 3];
      shapes.push(fill(zigzagBand(20 + k * 40, 11, 60, 120, 7.5), slot));
    }
    return shapes;
  })(),
});

export const geometricDot = defineMotif({
  id: 'geometric-dot',
  name: 'Ringed dot',
  category: 'geometric',
  tags: ['dot', 'polka', 'bindi', 'circle', 'spot', 'filler'],
  size: [100, 100],
  defaultColors: { primary: '#1f2c55', secondary: '#f3ead8', accent: '#c9a24a', ink: '#191513' },
  origin: 'The bindi dot: a plain polka for scatter and grid fields, with an optional inner ring.',
  shapes: [
    fill(circle(50, 50, 48), 'primary'),
    fill([circle(50, 50, 33), circle(50, 50, 27)], 'secondary', { fillRule: 'evenodd' }),
    fill(circle(50, 50, 11), 'accent'),
  ],
});

export const geometricPinDot = defineMotif({
  id: 'geometric-pin-dot',
  name: 'Pin dot',
  category: 'geometric',
  tags: ['pin dot', 'dot', 'spot', 'polka', 'filler', 'ground', 'archive-07'],
  size: [100, 100],
  defaultColors: { primary: '#f3ead8', secondary: '#f3ead8', accent: '#c9a24a', ink: '#191513' },
  origin: 'A pin dot centred in its cell, so fine dot grounds keep their spacing at small print sizes.',
  shapes: [fill(circle(50, 50, 20), 'primary'), fill(circle(50, 50, 7), 'secondary')],
});

/** S-curve (ogee edge) between two lattice nodes, leaving and arriving vertically. */
function ogeeEdge([x1, y1], [x2, y2]) {
  const midY = (y1 + y2) / 2;
  return contour([x1, y1], [curveTo([x1, midY - (y2 - y1) * 0.05], [x2, midY + (y2 - y1) * 0.05], [x2, y2])], false);
}

export const geometricOgee = defineMotif({
  id: 'geometric-ogee',
  name: 'Ogee lattice',
  category: 'geometric',
  tags: ['ogee', 'onion', 'lattice', 'damask', 'archive-02', 'repeat'],
  size: [200, 200],
  tileable: true,
  defaultColors: DYES.geometric,
  origin: 'The onion-arch (ogee) lattice of Mughal brocades, framing a flower in every cell.',
  shapes: (() => {
    const edges = [
      [[50, 0], [0, 100]], [[50, 0], [100, 100]], [[150, 0], [100, 100]], [[150, 0], [200, 100]],
      [[0, 100], [50, 200]], [[100, 100], [50, 200]], [[100, 100], [150, 200]], [[200, 100], [150, 200]],
      [[-50, 0], [0, 100]], [[250, 0], [200, 100]], [[0, 100], [-50, 200]], [[200, 100], [250, 200]],
    ].map(([a, b]) => ogeeEdge(a, b));
    const nodes = [[50, 0], [150, 0], [0, 100], [100, 100], [200, 100], [50, 200], [150, 200]];
    const cells = [[50, 100], [150, 100], [0, 0], [100, 0], [200, 0], [0, 200], [100, 200], [200, 200]];
    return [
      line(edges, 'primary', 6),
      line(edges, 'accent', 1.4),
      fill(nodes.map(([x, y]) => diamond(x, y, 7, 10)), 'accent'),
      fill(cells.flatMap(([x, y]) => petalRing({ x, y, count: 4, length: 22, width: 13, tip: 'round', belly: 0.6 })), 'secondary'),
      fill(cells.map(([x, y]) => circle(x, y, 4)), 'accent'),
      fill(cells.map(([x, y]) => circle(x, y, 1.6)), 'ink'),
    ];
  })(),
});

export const geometricHexagon = defineMotif({
  id: 'geometric-hexagon',
  name: 'Hexagon medallion',
  category: 'geometric',
  tags: ['hexagon', 'honeycomb', 'medallion', 'six', 'geometric', 'tile'],
  size: [200, 200],
  defaultColors: DYES.geometric,
  origin: 'A nested hexagon of Sindhi tile work; in half-drop rows it reads as a loose honeycomb.',
  shapes: (() => {
    const hex = (r, start = 90) =>
      polygon(Array.from({ length: 6 }, (_, i) => {
        const a = ((start + i * 60 - 90) * Math.PI) / 180;
        return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
      }));
    return [
      fill(hex(97), 'primary'),
      fill([hex(90), hex(86)], 'accent', { fillRule: 'evenodd' }),
      fill(hex(62, 120), 'secondary'),
      fill([hex(54, 120), hex(51, 120)], 'accent', { fillRule: 'evenodd' }),
      fill(petalRing({ x: 100, y: 100, count: 6, length: 38, width: 16, offset: 30 }), 'accent'),
      fill(circle(100, 100, 9), 'primary'),
      fill(circle(100, 100, 3.5), 'accent'),
      fill(Array.from({ length: 6 }, (_, i) => {
        const a = ((90 + i * 60 - 90) * Math.PI) / 180;
        return circle(100 + 74 * Math.cos(a), 100 + 74 * Math.sin(a), 4.2);
      }), 'accent'),
    ];
  })(),
});

export const geometricStripe = defineMotif({
  id: 'geometric-stripe',
  name: 'Ticking stripe',
  category: 'geometric',
  tags: ['stripe', 'pinstripe', 'ticking', 'line', 'archive-08', 'tailoring', 'repeat'],
  size: [40, 40],
  tileable: true,
  defaultColors: DYES.geometric,
  origin: 'A ticking stripe: broad bar, centre thread and side pinstripes, for shirting and linings.',
  shapes: [
    fill(rect(13, -2, 14, 44), 'primary'),
    fill(rect(19.2, -2, 1.6, 44), 'accent'),
    fill([rect(4.6, -2, 1.4, 44), rect(34, -2, 1.4, 44)], 'secondary'),
  ],
});

export const geometricChecker = defineMotif({
  id: 'geometric-checker',
  name: 'Chequer',
  category: 'geometric',
  tags: ['checker', 'check', 'chaupad', 'squares', 'gingham', 'repeat'],
  size: [100, 100],
  tileable: true,
  defaultColors: DYES.geometric,
  origin: 'The chaupad board chequer, alternating dyed squares each set with a gold lozenge.',
  shapes: [
    fill([rect(0, 0, 50, 50), rect(50, 50, 50, 50)], 'primary'),
    fill([rect(50, 0, 50, 50), rect(0, 50, 50, 50)], 'secondary'),
    fill([[25, 25], [75, 75], [75, 25], [25, 75]].map(([x, y]) => diamond(x, y, 9, 9)), 'accent'),
    fill([[25, 25], [75, 75], [75, 25], [25, 75]].map(([x, y]) => circle(x, y, 2.2)), 'ink'),
  ],
});

export const geometricZigzag = defineMotif({
  id: 'geometric-zigzag',
  name: 'Zigzag',
  category: 'geometric',
  tags: ['zigzag', 'lehariya', 'wave', 'line', 'stripe', 'repeat'],
  size: [100, 100],
  tileable: true,
  defaultColors: DYES.geometric,
  origin: 'Lehariya, the wave of Rajasthani tie-dye, redrawn as two crisp zigzag lines.',
  shapes: [
    fill(zigzagBand(25, 12, 50, 100, 3.2), 'primary'),
    fill(zigzagBand(75, 12, 50, 100, 3.2), 'secondary'),
    fill(dotsOnLine([0, 50], [100, 50], 3, 2.6), 'accent'),
  ],
});
