/*
 * Dupatta — a stole laid out flat with a soft lengthwise drape: a printed field,
 * decorated end panels, long borders down both selvedges, crosswise end
 * borders and tasselled ends. Shown full length, so it is drawn at a smaller
 * scale than the worn garments. The back view is the reverse face (mirrored).
 * Original design after Print Archive 04 and 09: a magenta star-rosette field
 * with plum paisley end panels and saffron battlement borders.
 */
import { band, defineGarment, drape, line, region, ridge, tie, valley } from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  closedPath,
  compound,
  edge,
  mirrorPath,
  openPath,
  part,
  reverse,
  shift,
} from './_build/path.js';

const leftEdge = edge('352 150, 346 380, 356 750, 346 1120, 352 1350');
const rightEdge = shift(leftEdge, 496, 0);
const topEdge = edge('352 150, 600 144, 848 150');
const bottomEdge = edge('352 1350, 600 1358, 848 1350');
const crossTop = edge('346 380, 594 386, 842 380');
const crossBottom = edge('346 1120, 594 1126, 842 1120');

const field = closedPath(
  crossTop,
  part(rightEdge, 1, 3),
  reverse(crossBottom),
  part(leftEdge, 3, 1),
);
const topPanel = closedPath(
  topEdge,
  part(rightEdge, 0, 1),
  reverse(crossTop),
  part(leftEdge, 1, 0),
);
const bottomPanel = closedPath(
  crossBottom,
  part(rightEdge, 3, 4),
  reverse(bottomEdge),
  part(leftEdge, 4, 3),
);

/** Edge height of a gently curved end at x (matches topEdge / bottomEdge closely enough for tassel roots). */
const endY = (x, centre, rim) => centre + (rim - centre) * ((x - 600) / 248) ** 2;

function tassels(direction) {
  const out = [];
  for (let i = 0; i < 9; i += 1) {
    const x = 380 + 55 * i;
    const rootY = direction < 0 ? endY(x, 144, 150) + 2 : endY(x, 1358, 1350) - 2;
    const knot = rootY + direction * 16;
    const tip = rootY + direction * 54;
    out.push(tie(`M ${x} ${rootY} L ${x} ${knot}`));
    out.push(
      line(
        `M ${x} ${knot} C ${x - 7} ${knot + direction * 10} ${x - 6} ${tip - direction * 8} ${x} ${tip} C ${x + 6} ${tip - direction * 8} ${x + 7} ${knot + direction * 10} ${x} ${knot} Z`,
      ),
    );
  }
  return out;
}

const view = {
  silhouette: closedPath(topEdge, rightEdge, reverse(bottomEdge), reverse(leftEdge)),
  regions: [
    region('field', field, { warp: drape(90, 0.15) }),
    region('end-panels', compound(topPanel, bottomPanel), { warp: drape(90, 0.1) }),
  ],
  borders: [
    band('long-borders', openPath(leftEdge), 'left', ['field', 'end-panels']),
    band('long-borders', openPath(reverse(rightEdge)), 'left', ['field', 'end-panels']),
    band('end-borders', openPath(crossTop), 'center', ['field', 'end-panels']),
    band('end-borders', openPath(crossBottom), 'center', ['field', 'end-panels']),
  ],
  folds: [
    valley(openPath(edge('470 152, 462 520, 474 900, 466 1352')), 0.45, 44),
    ridge(openPath(edge('560 148, 554 520, 566 900, 558 1356')), 0.35, 40),
    valley(openPath(edge('676 148, 686 520, 674 900, 684 1356')), 0.4, 44),
    ridge(openPath(edge('772 150, 782 520, 770 900, 780 1352')), 0.3, 36),
    valley(openPath(edge('380 1150, 470 1230, 560 1340')), 0.25, 28),
    valley(openPath(edge('640 160, 730 260, 820 370')), 0.25, 28),
  ],
  seams: [openPath(shift(topEdge, 0, 8)), openPath(shift(bottomEdge, 0, -8))],
  details: [...tassels(-1), ...tassels(1)],
};

const mirrorView = (v, shade) => ({
  silhouette: mirrorPath(v.silhouette),
  regions: v.regions.map((r) => ({ ...r, path: mirrorPath(r.path), shade })),
  borders: v.borders.map((b) => ({ ...b, path: mirrorPath(b.path) })),
  folds: v.folds.map((f) => ({ ...f, path: mirrorPath(f.path) })),
  seams: v.seams.map((d) => mirrorPath(d)),
  details: v.details.map((d) => ({ ...d, path: mirrorPath(d.path) })),
});

const MAGENTA = '#b5177a';
const PLUM = '#4b1a6b';
const SAFFRON = '#f6b81c';

export const dupatta = defineGarment({
  id: 'dupatta',
  name: 'Dupatta',
  category: 'Drapes',
  description:
    'Flat-draped stole with a printed field, end panels, long and end borders and tasselled ends.',
  regions: [
    { id: 'field', label: 'Field', group: 'drape' },
    { id: 'end-panels', label: 'End panels', group: 'drape' },
  ],
  borders: [
    { id: 'long-borders', label: 'Long borders' },
    { id: 'end-borders', label: 'End borders' },
  ],
  views: { front: view, back: mirrorView(view, 0.08) },
  defaults: {
    palette: [MAGENTA, PLUM, SAFFRON, '#e8412c', '#f9e7a6', '#2b8a5e', '#f4efe6'],
    regions: {
      field: dyed(MAGENTA, [
        print('ajrakh-rosette', {
          repeat: 'half-drop',
          size: 92,
          spacingX: 34,
          spacingY: 30,
          colors: { primary: SAFFRON, secondary: '#e8412c', accent: '#f9e7a6', ink: PLUM },
        }),
      ]),
      'end-panels': dyed(PLUM, [
        print('paisley-mughal', {
          repeat: 'brick',
          size: 110,
          spacingX: 20,
          spacingY: 24,
          colors: { primary: SAFFRON, secondary: '#e8412c', accent: '#2b8a5e', ink: '#f9e7a6' },
        }),
      ]),
    },
    borders: {
      'long-borders': border({
        width: 40,
        background: SAFFRON,
        line: PLUM,
        lineWidth: 1.5,
        layers: [
          borderMotif('ajrakh-kangura', {
            size: 0.75,
            colors: { primary: PLUM, secondary: '#e8412c' },
          }),
        ],
      }),
      'end-borders': border({
        width: 64,
        background: '#2a0f3d',
        line: SAFFRON,
        layers: [
          borderMotif('paisley-vine', {
            size: 0.85,
            spacing: 10,
            colors: { primary: SAFFRON, secondary: '#e8412c', accent: '#2b8a5e', ink: '#f9e7a6' },
          }),
        ],
      }),
    },
    fabric: { textureId: 'chanderi', intensity: 0.5 },
  },
});
