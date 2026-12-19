/*
 * Jumpsuit — sweetheart bodice on wide straps with cap sleeves, a deep gilded
 * waistband, pleated tapered trousers with slant pockets and ankle bands.
 * Original design after Look 02 "Gilded Tailoring": sand silk hand-blocked with
 * a multicolour Ajrakh quatrefoil grid, black sweetheart trim and black ankle bands.
 */
import { band, dart, defineGarment, line, pleat, region, ridge, valley } from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  closedPath,
  compound,
  edge,
  mirror,
  mirrorPath,
  offsetEdge,
  openPath,
  part,
  reverse,
  shift,
  symmetric,
  symmetricRing,
} from './_build/path.js';

/* Shared construction (screen-left half, form coordinates). */
const shoulder = edge('546 128, 490 142, 432 160');
const armhole = edge('432 160, 436 220, 444 300');
const side = edge('444 300, 452 400, 455 432, 455 500');
const waistTopHalf = edge('455 432, 530 436, 600 438 @0');
const waistMidHalf = edge('455 466, 530 470, 600 472 @0');
const waistBottomHalf = edge('455 500, 530 504, 600 506 @0');
const capOuter = edge('432 160, 404 196, 386 236, 380 262');
const capHem = edge('380 262, 412 286, 444 300');
const outerLeg = edge('455 500, 440 580, 422 700, 426 840, 444 1000, 466 1180, 478 1262');
const ankleTop = edge('478 1262, 566 1262');
const inseam = edge('600 786, 591 860, 581 1000, 572 1180, 566 1262');
const ankleHem = edge('480 1332, 522 1334, 564 1332');
const ankleOuter = edge('478 1262, 480 1332');
const ankleInner = edge('564 1332, 566 1262');

const cap = closedPath(capOuter, capHem, reverse(armhole));
const ankleBand = closedPath(ankleTop, reverse(ankleInner), reverse(ankleHem), reverse(ankleOuter));
const waistband = symmetricRing([reverse(waistTopHalf), part(side, 2, 3), waistBottomHalf]);
const trousers = symmetricRing([reverse(waistBottomHalf), outerLeg, ankleTop, reverse(inseam)]);
const legOutline = [outerLeg, ankleOuter, ankleHem, ankleInner, reverse(inseam)];
const sleeveRegions = (screenLeftId, screenRightId) => [
  region(screenLeftId, cap, { grain: 20 }),
  region(screenRightId, mirrorPath(cap), { grain: -20 }),
];
const commonBands = [
  band('waist-border', openPath(symmetric(waistMidHalf)), 'center', ['waistband']),
  band('hem-border', openPath(ankleHem), 'left', ['ankle-bands', 'trousers']),
  band('hem-border', mirrorPath(openPath(ankleHem)), 'left', ['ankle-bands', 'trousers']),
  band('sleeve-border', openPath(capHem), 'left', ['left-sleeve', 'right-sleeve']),
  band('sleeve-border', mirrorPath(openPath(capHem)), 'left', ['left-sleeve', 'right-sleeve']),
];
const pair = (make, d) => [make(d), make(mirrorPath(d))];
const legFolds = [
  valley(openPath(edge('596 792, 572 818, 552 868')), 0.45, 18),
  valley(openPath(edge('592 822, 574 856, 566 910')), 0.3, 16),
  valley(openPath(edge('452 970, 500 990, 560 984')), 0.3, 20),
  ridge(openPath(edge('456 1000, 506 1014, 572 1006')), 0.25, 18),
  valley(openPath(edge('470 1210, 518 1222, 570 1212')), 0.4, 14),
  ridge(openPath(edge('472 1228, 520 1238, 568 1230')), 0.35, 12),
  valley(openPath(edge('474 1244, 522 1252, 566 1246')), 0.35, 12),
  valley(openPath(edge('508 520, 500 640, 486 760')), 0.3, 30),
];
const chainLines = [450, 484].map((y) =>
  line(`M 456 ${y} C 504 ${y + 3} 556 ${y + 5} 600 ${y + 5} C 644 ${y + 5} 696 ${y + 3} 744 ${y}`),
);
const ankleLines = [line(openPath(ankleTop)), line(mirrorPath(openPath(ankleTop)))];
const waistLines = [
  line(openPath(symmetric(waistTopHalf))),
  line(openPath(symmetric(waistBottomHalf))),
];

/* Front: sweetheart neckline, pleats, slant pockets, fly. */
const neckHalf = edge('546 128, 545 178, 553 216, 571 240, 590 250, 600 270');
const front = {
  silhouette: symmetricRing([reverse(neckHalf), shoulder, capOuter, capHem, side, ...legOutline]),
  regions: [
    region(
      'bodice',
      symmetricRing([reverse(neckHalf), shoulder, armhole, part(side, 0, 2), waistTopHalf]),
    ),
    region('trousers', trousers),
    region('ankle-bands', compound(ankleBand, mirrorPath(ankleBand))),
    ...sleeveRegions('right-sleeve', 'left-sleeve'),
    region('waistband', waistband),
  ],
  borders: [
    band('neckline-border', openPath(neckHalf, mirror(neckHalf)), 'right', ['bodice']),
    ...commonBands,
  ],
  folds: [
    ...legFolds,
    ...legFolds.map((f) => ({ ...f, path: mirrorPath(f.path) })),
    ...pair((d) => valley(d, 0.3, 18), openPath(edge('470 340, 500 368, 532 380'))),
    ...pair((d) => valley(d, 0.35, 14), openPath(edge('396 214, 408 248, 418 280'))),
  ],
  seams: [
    openPath(offsetEdge(neckHalf, 5)),
    mirrorPath(openPath(offsetEdge(neckHalf, 5))),
    'M 612 506 L 612 690 C 612 708 606 716 598 724',
    ...pair((d) => d, openPath(shift(capHem, 0, -7))),
  ],
  details: [
    ...pair(line, openPath(armhole)),
    ...waistLines,
    ...chainLines,
    ...ankleLines,
    ...pair(pleat, 'M 522 506 L 524 612'),
    ...pair(pleat, 'M 556 506 L 556 588'),
    ...pair(line, 'M 466 506 C 462 540 454 574 446 606'),
    ...pair(dart, 'M 516 432 L 520 360'),
    line('M 600 506 L 600 724'),
  ],
};

/* Back: open back between the straps, darts, welt pockets, centre zip. */
const backNeckHalf = edge('600 232 @180, 576 230, 552 224');
const strapInner = edge('552 224, 548 176, 546 128');
const backNecklineBand = openPath(
  reverse(strapInner),
  symmetric(reverse(backNeckHalf)),
  mirror(reverse(strapInner)),
);
const back = {
  silhouette: symmetricRing([
    backNeckHalf,
    strapInner,
    shoulder,
    capOuter,
    capHem,
    side,
    ...legOutline,
  ]),
  regions: [
    region(
      'bodice',
      symmetricRing([backNeckHalf, strapInner, shoulder, armhole, part(side, 0, 2), waistTopHalf]),
    ),
    region('trousers', trousers),
    region('ankle-bands', compound(ankleBand, mirrorPath(ankleBand))),
    ...sleeveRegions('left-sleeve', 'right-sleeve'),
    region('waistband', waistband),
  ],
  borders: [band('neckline-border', backNecklineBand, 'right', ['bodice']), ...commonBands],
  folds: [
    ...legFolds,
    ...legFolds.map((f) => ({ ...f, path: mirrorPath(f.path) })),
    ...pair((d) => valley(d, 0.35, 26), openPath(edge('520 620, 556 700, 590 760'))),
  ],
  seams: [
    openPath(offsetEdge(reverse(strapInner), -5)),
    mirrorPath(openPath(offsetEdge(reverse(strapInner), -5))),
  ],
  details: [
    ...pair(line, openPath(armhole)),
    ...waistLines,
    ...chainLines,
    ...ankleLines,
    ...pair(dart, 'M 522 506 L 526 604'),
    ...pair(line, 'M 490 566 L 552 560'),
    ...pair(dart, 'M 520 432 L 522 350'),
    line('M 600 232 L 600 780'),
  ],
};

const SAND = '#ead3a8';
const BLACK = '#1c1a17';
const GILT = '#c9a24a';

export const jumpsuit = defineGarment({
  id: 'jumpsuit',
  name: 'Sweetheart jumpsuit',
  category: 'Sets',
  description:
    'Sweetheart-neck jumpsuit with cap sleeves, a gilded waistband and tapered trousers with ankle bands.',
  regions: [
    { id: 'bodice', label: 'Bodice', group: 'body' },
    { id: 'waistband', label: 'Waistband', group: 'trims' },
    { id: 'trousers', label: 'Trousers', group: 'body' },
    { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    { id: 'right-sleeve', label: 'Right sleeve', group: 'sleeves' },
    { id: 'ankle-bands', label: 'Ankle bands', group: 'trims' },
  ],
  borders: [
    { id: 'neckline-border', label: 'Neckline trim' },
    { id: 'waist-border', label: 'Waist border' },
    { id: 'hem-border', label: 'Hem border' },
    { id: 'sleeve-border', label: 'Sleeve border' },
  ],
  views: { front, back },
  defaults: {
    palette: [SAND, BLACK, GILT, '#2f6fa8', '#e0672a', '#7b4fa0', '#c8273d', '#2e8c86'],
    regions: {
      ...Object.fromEntries(
        ['bodice', 'trousers', 'left-sleeve', 'right-sleeve'].map((id) => [
          id,
          dyed(SAND, [
            print('ajrakh-quatrefoil', {
              repeat: 'grid',
              size: 46,
              spacingX: 8,
              spacingY: 8,
              colors: {
                primary: '#2f6fa8',
                secondary: '#e0672a',
                accent: '#7b4fa0',
                ink: '#c8273d',
              },
            }),
            print('ajrakh-star-in-square', {
              repeat: 'grid',
              size: 22,
              spacingX: 32,
              spacingY: 32,
              offsetX: 27,
              offsetY: 27,
              colors: { primary: '#2e8c86', secondary: '#e0672a', accent: SAND, ink: '#c8273d' },
            }),
          ]),
        ]),
      ),
      waistband: dyed(GILT, [
        print('geometric-chevron-stripe', {
          repeat: 'grid',
          size: 22,
          spacingX: 0,
          spacingY: 0,
          colors: { primary: '#e7c66f', secondary: '#9c7a2c' },
        }),
      ]),
      'ankle-bands': dyed(BLACK),
    },
    borders: {
      'neckline-border': border({ width: 16, background: BLACK, line: GILT, lineWidth: 1.5 }),
      'waist-border': border({
        visible: false,
        width: 30,
        layers: [borderMotif('geometric-zigzag', { size: 0.7, colors: { primary: '#f1d68a' } })],
      }),
      'hem-border': border({
        visible: false,
        width: 20,
        line: GILT,
        layers: [
          borderMotif('geometric-dot', { size: 0.4, spacing: 6, colors: { primary: GILT } }),
        ],
      }),
      'sleeve-border': border({ visible: false, width: 16, background: BLACK }),
    },
    fabric: { textureId: 'silk', intensity: 0.45 },
  },
});
