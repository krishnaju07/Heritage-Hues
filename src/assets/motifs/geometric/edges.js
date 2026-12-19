/* Geometric edge units for borders: temple spires (Kanjivaram) and scallops. Seamless along x. */
import { DYES, circle, contour, defineMotif, fill, insetPolygon, line, polygon, arcSegments } from '../_build/index.js';

/** Stepped temple spire filling the full tile width at its base. */
function spirePoints() {
  return [
    [0, 100], [8, 100], [8, 86], [18, 86], [18, 70], [28, 70], [28, 54], [38, 54], [38, 38], [46, 38], [50, 22],
    [54, 38], [62, 38], [62, 54], [72, 54], [72, 70], [82, 70], [82, 86], [92, 86], [92, 100], [100, 100],
  ];
}

export const geometricTempleSpire = defineMotif({
  id: 'geometric-temple-spire',
  name: 'Temple spire',
  category: 'geometric',
  tags: ['temple', 'gopuram', 'spire', 'kanjivaram', 'border', 'stepped', 'continuous'],
  continuous: true,
  size: [100, 100],
  defaultColors: { primary: '#c9a24a', secondary: '#6b1e2e', accent: '#f3e7cf', ink: '#2a1a14' },
  origin: 'The temple (gopuram) border of Kanjivaram silks: stepped spires rising from the selvedge.',
  shapes: (() => {
    const outer = spirePoints();
    const inner = [
      [24, 100], [24, 90], [32, 90], [32, 76], [40, 76], [40, 62], [46, 62], [50, 48], [54, 62], [60, 62], [60, 76], [68, 76], [68, 90], [76, 90], [76, 100],
    ];
    return [
      fill(polygon(outer), 'primary'),
      fill(insetPolygon(inner, 0), 'secondary'),
      line(insetPolygon(inner, 3.2), 'accent', 1),
      line(polygon([[8, 94], [92, 94]], false), 'accent', 1.2),
      fill(circle(50, 13, 6.5), 'primary'),
      fill(circle(50, 13, 2.6), 'secondary'),
      fill([circle(50, 82, 3), circle(36, 94, 2), circle(64, 94, 2)], 'primary'),
    ];
  })(),
});

export const geometricScallop = defineMotif({
  id: 'geometric-scallop',
  name: 'Scallop',
  category: 'geometric',
  tags: ['scallop', 'arch', 'shell', 'edge', 'border', 'hem', 'continuous'],
  continuous: true,
  size: [100, 50],
  defaultColors: DYES.geometric,
  origin: 'Half-moon scallops, the cut-and-faced hem edge of kurtas and dupattas, as a printed border.',
  shapes: [
    fill(scallop(48), 'primary'),
    line(scallopLine(40), 'accent', 1.4),
    fill(scallop(30), 'secondary'),
    fill(circle(50, 10, 4), 'accent'),
  ],
});

/** Closed half-disc hanging down from the top edge (centre (50, 0), radius r). */
function scallop(r) {
  return contour([50 + r, 0], [...arcSegments(50, 0, r, 90, 270)]);
}

/** Open arc of the same scallop, for the inner line. */
function scallopLine(r) {
  return contour([50 + r, 0], arcSegments(50, 0, r, 90, 270), false);
}
