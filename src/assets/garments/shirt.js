/*
 * Shirt — tailored silk shirt with a pointed collar on a stand, button placket,
 * chest pocket, back yoke with a box pleat, long sleeves with barrel cuffs and a
 * curved shirt-tail hem. Original design after Look 05 "Plum Monochrome": plum
 * silk with an Ajrakh star-in-square lattice in madder red.
 */
import {
  band,
  button,
  dart,
  defineGarment,
  line,
  pleat,
  region,
  ridge,
  valley,
} from './_build/define.js';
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
  symmetric,
  symmetricRing,
  edge,
} from './_build/path.js';
import { buildSleeve, elbowFolds, gatherFolds } from './_build/sleeve.js';

/* Shared construction (screen-left half, form coordinates). */
const frontNeck = edge('600 170 @180, 586 169, 566 163, 548 146, 538 120');
const backNeck = edge('600 134 @180, 566 131, 538 120');
const shoulder = edge('538 120, 508 131, 470 144, 430 158');
const armhole = edge('430 158, 433 200, 436 236, 444 306');
const side = edge('444 306, 452 470, 444 580, 436 690');
const hemHalf = edge('436 690, 466 734, 524 756, 584 761.6, 600 762 @0');
const hem = symmetric(hemHalf);
const backHemHalf = edge('436 690, 466 740, 524 764, 600 770 @0');
const backHem = symmetric(backHemHalf);

const sleeve = buildSleeve({
  armhole,
  cap: edge('396 198, 364 254'),
  stations: edge('390 328 @100, 364 450 @86, 342 556 @78, 330 606 @74, 320 666 @74'),
  cuff: 3,
});
const sleeveRegions = (screenLeftId, screenRightId) => [
  region(screenLeftId, sleeve.path, { grain: 12 }),
  region(screenRightId, mirrorPath(sleeve.path), { grain: -12 }),
];
const cuffs = compound(sleeve.cuffPath, mirrorPath(sleeve.cuffPath));
const cuffBands = [
  band('cuff-border', sleeve.hemPath, 'left', ['cuffs', 'left-sleeve', 'right-sleeve']),
  band('cuff-border', mirrorPath(sleeve.hemPath), 'left', ['cuffs', 'left-sleeve', 'right-sleeve']),
];
const pairLines = (edge) => [line(openPath(edge)), line(openPath(mirror(edge)))];
const sleeveFolds = [
  ...elbowFolds(sleeve, 1, 0.45),
  ...gatherFolds(sleeve, 3, { count: 3, length: 50, strength: 0.32 }),
];
const mirrorFold = (f) => ({ ...f, path: mirrorPath(f.path) });
const sleevePleats = (() => {
  const { c, a, n } = sleeve.frames[3];
  const at = (along, across) => [
    c[0] + a[0] * along + n[0] * across,
    c[1] + a[1] * along + n[1] * across,
  ];
  const p = openPath([at(0, 8), at(-34, 6)]);
  const q = openPath([at(0, 20), at(-30, 19)]);
  return [pleat(p), pleat(q), pleat(mirrorPath(p)), pleat(mirrorPath(q))];
})();

/* Front: collar on a stand, placket, pocket. */
const rollTop = edge('546 94, 566 118, 590 142');
const leafFront = edge('590 142, 572 188, 548 234');
const leafFall = edge('548 234, 520 198, 505 156, 508 131, 524 108, 546 94');
const backArc = edge('600 86 @180, 572 88, 546 94');
const standTop = edge('590 142, 600 142 @0');
const leaf = closedPath(rollTop, leafFront, leafFall);
const collarFront = compound(
  symmetricRing([backArc, rollTop, standTop]),
  symmetricRing([reverse(standTop), edge('590 142, 586 169'), part(frontNeck, 1, 0)]),
  leaf,
  mirrorPath(leaf),
);
const collarBandPath = openPath(reverse(part(leafFall, 0, 2)), reverse(leafFront));
const placket = closedPath(edge('584 160, 584 761.6'), part(hem, 3, 5), edge('616 761.6, 616 160'));
const pocketEdge = edge('660 296, 742 296');
const pocket = closedPath(
  pocketEdge,
  edge('742 296, 742 382'),
  edge('742 382, 701 398'),
  edge('701 398, 660 382'),
);

const front = {
  silhouette: symmetricRing([
    backArc,
    reverse(part(leafFall, 3, 5)),
    part(shoulder, 1, 3),
    sleeve.outer,
    sleeve.hem,
    sleeve.inner,
    side,
    hemHalf,
  ]),
  regions: [
    region('front-body', symmetricRing([frontNeck, shoulder, armhole, side, hemHalf])),
    ...sleeveRegions('right-sleeve', 'left-sleeve'),
    region('cuffs', cuffs),
    region('placket', placket),
    region('pocket', pocket),
    region('collar', collarFront),
  ],
  borders: [
    band('placket-border', 'M 600 168 L 600 762', 'center', ['placket', 'front-body']),
    band('hem-border', openPath(hem), 'left', ['front-body', 'placket']),
    ...cuffBands,
    band('collar-border', collarBandPath, 'left', ['collar']),
    band('collar-border', mirrorPath(collarBandPath), 'left', ['collar']),
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('456 330, 486 350, 520 356')), 0.32, 22),
    valley(mirrorPath(openPath(edge('456 330, 486 350, 520 356'))), 0.32, 22),
    valley(openPath(edge('512 580, 508 680, 500 752')), 0.28, 34),
    valley(mirrorPath(openPath(edge('512 580, 508 680, 500 752'))), 0.28, 34),
    ridge(openPath(edge('548 470, 546 620, 542 758')), 0.25, 30),
    ridge(mirrorPath(openPath(edge('548 470, 546 620, 542 758'))), 0.25, 30),
  ],
  seams: [
    openPath(offsetEdge(hem, 10)),
    'M 588 172 L 588 758',
    'M 612 172 L 612 758',
    openPath(edge('664 304, 738 304')),
    openPath(edge('664 296, 664 379, 701 393, 738 379, 738 296')),
    openPath(offsetEdge(leafFront, 4)),
    mirrorPath(openPath(offsetEdge(leafFront, 4))),
    openPath(offsetEdge(sleeve.cuffLine, -6)),
    mirrorPath(openPath(offsetEdge(sleeve.cuffLine, -6))),
  ],
  details: [
    ...pairLines(armhole),
    ...pairLines(sleeve.cuffLine),
    line(openPath(symmetric(reverse(frontNeck)))),
    dart('M 520 392 L 526 476 L 521 566'),
    dart(mirrorPath('M 520 392 L 526 476 L 521 566')),
    ...sleevePleats,
    button(600, 156, 5),
    ...[214, 290, 366, 442, 518, 594, 670].map((y) => button(600, y, 6)),
  ],
};

/* Back: yoke with a box pleat, collar fall. */
const yokeSeamHalf = edge('436 236, 520 244, 600 248 @0');
const backCollarHalf = edge('600 90 @180, 572 91, 546 96');
const backCollarSide = edge('546 96, 522 110, 508 131');
const backFallHalf = edge('508 131, 540 153, 600 161 @0');
const back = {
  silhouette: symmetricRing([
    backCollarHalf,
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
    region('cuffs', cuffs),
    region('yoke', symmetricRing([backNeck, shoulder, part(armhole, 0, 2), yokeSeamHalf])),
    region('collar', symmetricRing([backCollarHalf, backCollarSide, backFallHalf])),
  ],
  borders: [
    band('hem-border', openPath(backHem), 'left', ['back-body']),
    ...cuffBands,
    band('collar-border', openPath(symmetric(backFallHalf)), 'left', ['collar']),
  ],
  folds: [
    ...sleeveFolds,
    ...sleeveFolds.map(mirrorFold),
    valley(openPath(edge('586 252, 584 330, 578 420')), 0.35, 20),
    valley(mirrorPath(openPath(edge('586 252, 584 330, 578 420'))), 0.35, 20),
    valley(openPath(edge('500 420, 512 560, 506 760')), 0.3, 40),
    valley(mirrorPath(openPath(edge('500 420, 512 560, 506 760'))), 0.3, 40),
  ],
  seams: [
    openPath(offsetEdge(backHem, 10)),
    openPath(offsetEdge(symmetric(yokeSeamHalf), -6)),
    openPath(offsetEdge(sleeve.cuffLine, -6)),
    mirrorPath(openPath(offsetEdge(sleeve.cuffLine, -6))),
  ],
  details: [
    ...pairLines(armhole),
    ...pairLines(sleeve.cuffLine),
    line(openPath(symmetric(yokeSeamHalf))),
    pleat('M 586 248 L 586 330'),
    pleat('M 614 248 L 614 330'),
    ...(() => {
      const f = sleeve.frames[3];
      const vent = [f.c[0] + f.n[0] * -18, f.c[1] + f.n[1] * -18];
      const top = [vent[0] - f.a[0] * 70, vent[1] - f.a[1] * 70];
      const d = openPath([top, vent]);
      const b = sleeve.frames[4];
      const cuffButton = [
        (f.outer[0] + b.outer[0]) / 2 + f.n[0] * 10,
        (f.outer[1] + b.outer[1]) / 2 + f.n[1] * 10,
      ];
      return [
        line(d),
        line(mirrorPath(d)),
        button(cuffButton[0], cuffButton[1], 5),
        button(1200 - cuffButton[0], cuffButton[1], 5),
      ];
    })(),
  ],
};

const PLUM = '#5b2a6e';
const MADDER = '#c8273d';

export const shirt = defineGarment({
  id: 'shirt',
  name: 'Silk shirt',
  category: 'Tops',
  description:
    'Tailored shirt with a pointed collar on a stand, placket, chest pocket, back yoke and barrel cuffs.',
  regions: [
    { id: 'front-body', label: 'Front body', group: 'body' },
    { id: 'back-body', label: 'Back body', group: 'body' },
    { id: 'yoke', label: 'Back yoke', group: 'body' },
    { id: 'collar', label: 'Collar', group: 'trims' },
    { id: 'placket', label: 'Placket', group: 'trims' },
    { id: 'left-sleeve', label: 'Left sleeve', group: 'sleeves' },
    { id: 'right-sleeve', label: 'Right sleeve', group: 'sleeves' },
    { id: 'cuffs', label: 'Cuffs', group: 'sleeves' },
    { id: 'pocket', label: 'Chest pocket', group: 'trims' },
  ],
  borders: [
    { id: 'placket-border', label: 'Placket border' },
    { id: 'hem-border', label: 'Hem border' },
    { id: 'cuff-border', label: 'Cuff border' },
    { id: 'collar-border', label: 'Collar edge' },
  ],
  views: { front, back },
  defaults: {
    palette: [PLUM, MADDER, '#8e3fa6', '#f0a24b', '#f4d9e4', '#3a1844', '#f4efe6'],
    regions: Object.fromEntries(
      [
        'front-body',
        'back-body',
        'yoke',
        'left-sleeve',
        'right-sleeve',
        'placket',
        'pocket',
        'cuffs',
        'collar',
      ].map((id) => [
        id,
        dyed(
          PLUM,
          ['front-body', 'back-body', 'left-sleeve', 'right-sleeve'].includes(id)
            ? [
                print('ajrakh-star-in-square', {
                  repeat: 'diamond',
                  size: 120,
                  spacingX: 10,
                  spacingY: 10,
                  colors: {
                    primary: MADDER,
                    secondary: '#8e3fa6',
                    accent: '#f0a24b',
                    ink: '#3a1844',
                  },
                }),
                print('floral-bloom-roundel', {
                  repeat: 'half-drop',
                  size: 40,
                  spacingX: 90,
                  spacingY: 90,
                  offsetX: 65,
                  colors: {
                    primary: MADDER,
                    secondary: '#f0a24b',
                    accent: '#f4d9e4',
                    ink: '#3a1844',
                  },
                }),
              ]
            : [],
        ),
      ]),
    ),
    borders: {
      'collar-border': border({
        width: 12,
        layers: [
          borderMotif('geometric-dot', { size: 0.5, spacing: 4, colors: { primary: '#f0a24b' } }),
        ],
      }),
      'placket-border': border({
        visible: false,
        width: 32,
        line: MADDER,
        layers: [borderMotif('ajrakh-chevron', { size: 0.6, colors: { primary: MADDER } })],
      }),
      'hem-border': border({
        visible: false,
        width: 40,
        line: MADDER,
        layers: [borderMotif('ajrakh-kangura', { size: 0.7, colors: { primary: MADDER } })],
      }),
      'cuff-border': border({
        visible: false,
        width: 36,
        line: '#f0a24b',
        layers: [borderMotif('ajrakh-trefoil', { size: 0.6, colors: { primary: MADDER } })],
      }),
    },
    fabric: { textureId: 'silk', intensity: 0.45 },
  },
});
