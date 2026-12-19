/*
 * Blazer — single-breasted tailored blazer with notched lapels, flap pockets
 * and a breast welt, a belted waist, rounded front hem and a back vent.
 * Original design after Look 03 "Botanical Suiting": chartreuse wool-blend with
 * black Kalamkari bird cartouches and pin dots, black leather belt.
 */
import { band, button, dart, defineGarment, line, region, ridge, valley } from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  closedPath,
  compound,
  mirror,
  mirrorPath,
  offsetEdge,
  openPath,
  part,
  reverse,
  shift,
  symmetric,
  symmetricRing,
  edge,
} from './_build/path.js';
import { buildSleeve, elbowFolds } from './_build/sleeve.js';

/* Shared construction (screen-left half, form coordinates). */
const shoulder = edge('538 122, 508 131, 468 143, 424 156');
const armhole = edge('424 156, 430 230, 442 312');
const side = edge('442 312, 450 400, 454 480, 454 518, 446 600, 438 700');
const backNeck = edge('600 134 @180, 566 131, 538 122');
const beltTopHalf = edge('454 480, 530 484, 600 486 @0');
const beltBottomHalf = edge('454 518, 530 522, 600 524 @0');
const belt = symmetricRing([reverse(beltTopHalf), part(side, 2, 3), beltBottomHalf]);

const sleeve = buildSleeve({
  armhole,
  cap: edge('392 196, 362 252'),
  stations: edge('386 328 @104, 360 448 @92, 338 560 @84, 322 664 @80'),
});
const sleeveRegions = (screenLeftId, screenRightId) => [
  region(screenLeftId, sleeve.path, { grain: 12 }),
  region(screenRightId, mirrorPath(sleeve.path), { grain: -12 }),
];
const cuffBands = [
  band('cuff-border', sleeve.hemPath, 'left', ['left-sleeve', 'right-sleeve']),
  band('cuff-border', mirrorPath(sleeve.hemPath), 'left', ['left-sleeve', 'right-sleeve']),
];
const sleeveFolds = elbowFolds(sleeve, 1, 0.45);
const mirrorFold = (f) => ({ ...f, path: mirrorPath(f.path) });
const pairLines = (edge) => [line(openPath(edge)), line(openPath(mirror(edge)))];
const beltDetails = [
  line(openPath(symmetric(beltTopHalf))),
  line(openPath(symmetric(beltBottomHalf))),
  line('M 578 474 L 624 474 L 624 534 L 578 534 Z'),
  line('M 586 482 L 616 482 L 616 526 L 586 526 Z'),
  line('M 586 505 L 632 505'),
  button(656, 505, 2.5),
  button(676, 505, 2.5),
  button(696, 505, 2.5),
];

/* Front: lapels, collar, open neck showing the lining. */
const roll = edge('600 468, 578 372, 557 282, 553 232, 548 150');
const lapelOuter = edge('600 468, 564 412, 508 322, 464 258');
const lapelTop = edge('464 258, 503 249');
const gorge = edge('503 249, 553 232');
const collarEnd = edge('511 225, 503 249');
const collarOuter = edge('538 122, 530 150, 519 190, 511 225');
const backArcHalf = edge('600 104 @180, 570 106, 540 114');
const innerNeckHalf = edge('548 150, 574 156, 600 158 @0');
const hemSide = edge('438 700, 500 704, 556 704');
const frontEdge = edge('556 704, 580 676, 595 630, 600 575 @-90');
const liningHemHalf = edge('556 704, 578 707, 600 708 @0');

const lapel = closedPath(lapelOuter, lapelTop, gorge, part(roll, 3, 0));
const collarFront = closedPath(
  collarEnd,
  gorge,
  part(roll, 3, 4),
  edge('548 150, 540 114'),
  edge('540 114, 538 122'),
  collarOuter,
);
const flap = closedPath(
  edge('468 566, 566 560'),
  edge('566 560, 568 602'),
  edge('568 602, 520 607, 472 610'),
  edge('472 610, 468 566'),
);
const welt = closedPath(
  edge('656 300, 734 292'),
  edge('734 292, 735 308'),
  edge('735 308, 657 316'),
);
const flapEdge = openPath(edge('472 610, 520 607, 568 602'));

const front = {
  silhouette: symmetricRing([
    backArcHalf,
    edge('540 114, 538 122'),
    shoulder,
    sleeve.outer,
    sleeve.hem,
    sleeve.inner,
    side,
    hemSide,
    liningHemHalf,
  ]),
  regions: [
    region(
      'lining',
      compound(
        symmetricRing([reverse(innerNeckHalf), reverse(roll)]),
        symmetricRing([reverse(frontEdge), liningHemHalf]),
      ),
      { shade: 0.4 },
    ),
    region(
      'front-body',
      symmetricRing([roll, edge('548 150, 538 122'), shoulder, armhole, side, hemSide, frontEdge]),
    ),
    ...sleeveRegions('right-sleeve', 'left-sleeve'),
    region('pockets', compound(flap, mirrorPath(flap), welt)),
    region('lapels', compound(lapel, mirrorPath(lapel)), { grain: 0 }),
    region(
      'collar',
      compound(
        symmetricRing([backArcHalf, edge('540 114, 548 150'), innerNeckHalf]),
        collarFront,
        mirrorPath(collarFront),
      ),
    ),
    region('belt', belt),
  ],
  borders: [
    band('lapel-border', openPath(lapelOuter), 'right', ['lapels']),
    band('lapel-border', mirrorPath(openPath(lapelOuter)), 'right', ['lapels']),
    band('hem-border', openPath(hemSide), 'left', ['front-body']),
    band('hem-border', mirrorPath(openPath(hemSide)), 'left', ['front-body']),
    ...cuffBands,
    band('pocket-border', flapEdge, 'left', ['pockets']),
    band('pocket-border', mirrorPath(flapEdge), 'left', ['pockets']),
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('456 330, 486 352, 516 362')), 0.3, 22),
    valley(mirrorPath(openPath(edge('456 330, 486 352, 516 362'))), 0.3, 22),
    valley(openPath(edge('520 528, 534 560, 560 572')), 0.35, 18),
    valley(mirrorPath(openPath(edge('520 528, 534 560, 560 572'))), 0.35, 18),
    ridge(openPath(edge('500 620, 504 660, 512 700')), 0.25, 26),
    ridge(mirrorPath(openPath(edge('500 620, 504 660, 512 700'))), 0.25, 26),
  ],
  seams: [
    openPath(offsetEdge(lapelOuter, -5)),
    mirrorPath(openPath(offsetEdge(lapelOuter, -5))),
    openPath(offsetEdge(reverse(collarOuter), -5)),
    mirrorPath(openPath(offsetEdge(reverse(collarOuter), -5))),
    openPath(shift(hemSide, 0, -8)),
    mirrorPath(openPath(shift(hemSide, 0, -8))),
  ],
  details: [
    ...pairLines(armhole),
    ...pairLines(roll),
    ...pairLines(gorge),
    dart('M 520 392 L 524 470'),
    dart(mirrorPath('M 520 392 L 524 470')),
    line('M 520 528 L 518 560'),
    line(mirrorPath('M 520 528 L 518 560')),
    line(openPath(edge('468 568, 566 562'))),
    line(mirrorPath(openPath(edge('468 568, 566 562')))),
    ...beltDetails,
    button(600, 552, 8),
  ],
};

/* Back: centre seam with a vent, princess seams, collar fall, belt. */
const backHemHalf = edge('438 700, 520 706, 600 708 @0');
const backCollarTop = edge('600 98 @180, 570 100, 540 108');
const backCollarSide = edge('540 108, 522 118, 508 131');
const backFall = edge('508 131, 546 160, 600 168 @0');
const princess = edge('430 230, 492 390, 516 520, 528 706');
const ventDetails = [
  line('M 600 168 L 600 708'),
  line('M 610 600 L 610 708'),
  line('M 600 592 L 610 600'),
];
const sleeveButtons = (() => {
  const f = sleeve.frames[3];
  return [10, 26, 42].flatMap((d) => {
    const x = f.c[0] - f.a[0] * d - f.n[0] * 22;
    const y = f.c[1] - f.a[1] * d - f.n[1] * 22;
    return [button(x, y, 4), button(1200 - x, y, 4)];
  });
})();
const back = {
  silhouette: symmetricRing([
    backCollarTop,
    backCollarSide,
    part(shoulder, 1, 3),
    sleeve.outer,
    sleeve.hem,
    sleeve.inner,
    side,
    backHemHalf,
  ]),
  regions: [
    region('back-body', symmetricRing([backNeck, shoulder, armhole, side, backHemHalf])),
    ...sleeveRegions('left-sleeve', 'right-sleeve'),
    region('collar', symmetricRing([backCollarTop, backCollarSide, backFall])),
    region('belt', belt),
  ],
  borders: [
    band('hem-border', openPath(symmetric(backHemHalf)), 'left', ['back-body']),
    ...cuffBands,
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('480 220, 520 300, 540 400')), 0.25, 30),
    valley(mirrorPath(openPath(edge('480 220, 520 300, 540 400'))), 0.25, 30),
    ridge(openPath(edge('560 540, 566 620, 570 700')), 0.25, 30),
    ridge(mirrorPath(openPath(edge('560 540, 566 620, 570 700'))), 0.25, 30),
  ],
  seams: [
    openPath(offsetEdge(symmetric(backFall), 5)),
    openPath(shift(symmetric(backHemHalf), 0, -8)),
  ],
  details: [
    ...pairLines(armhole),
    ...pairLines(princess),
    ...ventDetails,
    ...beltDetails.slice(0, 2),
    line('M 454 476 L 454 526'),
    line(mirrorPath('M 454 476 L 454 526')),
    ...sleeveButtons,
  ],
};

const CHARTREUSE = '#b4c02a';
const INK = '#1c1a17';

export const blazer = defineGarment({
  id: 'blazer',
  name: 'Belted blazer',
  category: 'Outerwear',
  description:
    'Single-breasted blazer with notched lapels, flap pockets, belted waist and a back vent.',
  regions: [
    { id: 'front-body', label: 'Front body', group: 'body' },
    { id: 'back-body', label: 'Back body', group: 'body' },
    { id: 'lapels', label: 'Lapels', group: 'trims' },
    { id: 'collar', label: 'Collar', group: 'trims' },
    { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    { id: 'right-sleeve', label: 'Right sleeve', group: 'sleeves' },
    { id: 'pockets', label: 'Pockets', group: 'trims' },
    { id: 'belt', label: 'Belt', group: 'trims' },
    { id: 'lining', label: 'Lining', group: 'trims' },
  ],
  borders: [
    { id: 'lapel-border', label: 'Lapel edge' },
    { id: 'hem-border', label: 'Hem border' },
    { id: 'cuff-border', label: 'Cuff border' },
    { id: 'pocket-border', label: 'Pocket flap edge' },
  ],
  views: { front, back },
  defaults: {
    palette: [CHARTREUSE, INK, '#d9423b', '#f2c230', '#3f8f8c', '#8fa1c9', '#f4efe6'],
    regions: {
      ...Object.fromEntries(
        ['front-body', 'back-body', 'left-sleeve', 'right-sleeve', 'lapels', 'pockets'].map(
          (id) => [
            id,
            dyed(CHARTREUSE, [
              print('geometric-dot', {
                repeat: 'half-drop',
                size: 12,
                spacingX: 30,
                spacingY: 30,
                colors: { primary: '#e6ea9a' },
              }),
              print('kalamkari-bird-on-branch', {
                repeat: 'half-drop',
                size: 150,
                spacingX: 70,
                spacingY: 60,
                colors: { primary: INK, secondary: '#d9423b', accent: '#f2c230', ink: '#3f8f8c' },
              }),
            ]),
          ],
        ),
      ),
      collar: dyed(CHARTREUSE),
      belt: dyed(INK),
      lining: dyed('#6f7420'),
    },
    borders: {
      'lapel-border': border({
        width: 10,
        layers: [borderMotif('geometric-stripe', { size: 0.6, colors: { primary: INK } })],
      }),
      'pocket-border': border({ width: 8, background: INK }),
      'hem-border': border({
        visible: false,
        width: 40,
        line: INK,
        layers: [
          borderMotif('kalamkari-flowering-vine', {
            size: 0.8,
            colors: { primary: INK, secondary: '#d9423b' },
          }),
        ],
      }),
      'cuff-border': border({
        visible: false,
        width: 32,
        line: INK,
        layers: [
          borderMotif('kalamkari-bud-spray', { size: 0.7, rotation: 90, colors: { primary: INK } }),
        ],
      }),
    },
    fabric: { textureId: 'wool', intensity: 0.5 },
  },
});
