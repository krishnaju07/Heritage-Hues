/*
 * Saree — a Nivi drape over a short-sleeved blouse: the lower wrap, fanned
 * front pleats tucked at the navel, and the pallu rising across the chest over
 * the wearer's left shoulder (screen right in front) to fall down the back.
 * The saree's two lengthwise borders run along the hem and both pallu edges;
 * the pallu's cross border sits on the shoulder in front and at its end behind.
 * Original design after Print Archive 09 and 10: a sunlit yellow body with madder
 * droplets, a paisley-in-vine hem border and a plum paisley pallu.
 */
import {
  band,
  dart,
  defineGarment,
  drape,
  line,
  pleat,
  region,
  ridge,
  tie,
  valley,
} from './_build/define.js';
import { border, borderMotif, dyed, print } from './_build/defaults.js';
import {
  closedPath,
  compound,
  edge,
  mirror,
  mirrorPath,
  openPath,
  part,
  reverse,
  shift,
  symmetric,
  symmetricRing,
} from './_build/path.js';
import { buildSleeve } from './_build/sleeve.js';

/* Blouse and lower wrap (screen-left half, form coordinates). */
const shoulder = edge('540 124, 488 140, 434 160');
const armhole = edge('434 160, 438 228, 446 300');
const blouseSide = edge('446 300, 452 350, 456 382');
const bodySide = edge('470 488, 440 600, 432 700, 428 800, 421 1080, 410 1388');
const hem = symmetric(edge('410 1388, 500 1393.5, 600 1396 @0'));
const sleeve = buildSleeve({
  armhole,
  cap: [
    [404, 200],
    [372, 248],
  ],
  stations: [
    [392, 300, 100],
    [378, 348, 94],
  ],
});
const sleeves = compound(sleeve.path, mirrorPath(sleeve.path));
const leftOutline = [shoulder, sleeve.outer, sleeve.hem, sleeve.inner, blouseSide];
const rightOutline = [
  mirror(blouseSide),
  mirror(sleeve.inner),
  mirror(sleeve.hem),
  mirror(sleeve.outer),
  mirror(shoulder),
];
const body = (waist) =>
  closedPath(waist, reverse(mirror(bodySide)), reverse(hem), reverse(bodySide));
const lerpEdges = (a, b, t) =>
  a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
const pair = (make, d) => [make(d), make(mirrorPath(d))];
const bodyFolds = [
  valley(openPath(edge('436 900, 430 1150, 424 1390')), 0.3, 30),
  ridge(openPath(edge('462 820, 466 1100, 462 1392')), 0.25, 30),
];

/* Front. */
const neck = symmetric(edge('540 124, 548 186, 574 214, 600 220 @0'));
const blouseHem = symmetric(edge('456 382, 488 385.5, 545 391, 600 394 @0'));
const waist = symmetric(edge('470 488, 530 489.5, 548 489.7, 560 489.8, 600 490 @0'));
const pleatLeft = edge('548 489.7, 530 800, 512 1100, 500 1393.5');
const upper = edge('470 488, 545 391, 600 300, 622 260, 636 232, 652 186');
const lower = edge('432 700, 560 590, 640 489.8, 712 385.5, 750 290, 766 160');
const pleats = closedPath(
  part(waist, 2, 6),
  reverse(mirror(pleatLeft)),
  part(hem, 3, 1),
  reverse(pleatLeft),
);
const palluFront = closedPath(
  upper,
  part(neck, 5, 6),
  reverse(mirror(shoulder)),
  reverse(lower),
  part(bodySide, 2, 0),
);
const pleatLines = [1, 2, 3, 4, 5, 6].map((i) => [548 + (104 * i) / 7, 500 + (200 * i) / 7]);
const palluFrontFolds = [0.28, 0.5, 0.72].map((t, i) =>
  (i % 2 ? ridge : valley)(openPath(lerpEdges(upper, lower, t)), i % 2 ? 0.35 : 0.5, 18),
);

const front = {
  silhouette: closedPath(
    ...leftOutline,
    part(blouseHem, 0, 2),
    part(upper, 1, 0),
    bodySide,
    hem,
    mirror(bodySide),
    part(waist, 8, 5),
    part(lower, 2, 3),
    part(blouseHem, 5, 6),
    ...rightOutline,
    reverse(neck),
  ),
  regions: [
    region('blouse-sleeves', sleeves),
    region(
      'blouse',
      symmetricRing([
        reverse(part(neck, 0, 3)),
        shoulder,
        armhole,
        blouseSide,
        part(blouseHem, 0, 3),
      ]),
    ),
    region('body', body(waist)),
    region('pleats', pleats, { warp: drape(90, 0.45) }),
    region('pallu', palluFront, { grain: 28, warp: drape(-62, 0.3) }),
  ],
  borders: [
    band('top-border', openPath(upper), 'right', ['pallu']),
    band('bottom-border', openPath(hem), 'left', ['body', 'pleats']),
    band('bottom-border', openPath(lower), 'left', ['pallu']),
    band('side-border', openPath(pleatLeft), 'center', ['pleats', 'body']),
    band('pallu-border', openPath(edge('636 232, 694 262, 750 290')), 'center', ['pallu']),
  ],
  folds: [
    ...pleatLines.map(([top, bottom], i) =>
      (i % 2 ? ridge : valley)(`M ${top} 491 L ${bottom} 1392`, i % 2 ? 0.45 : 0.6, 14),
    ),
    ...palluFrontFolds,
    valley(openPath(edge('432 760, 470 640, 520 548')), 0.35, 26),
    valley(openPath(edge('768 760, 730 640, 676 540')), 0.35, 26),
    ...bodyFolds,
    ...bodyFolds.map((f) => ({ ...f, path: mirrorPath(f.path) })),
  ],
  seams: [
    openPath(shift(part(blouseHem, 0, 2), 0, -7)),
    openPath(shift(sleeve.hem, 0, -8)),
    mirrorPath(openPath(shift(sleeve.hem, 0, -8))),
  ],
  details: [
    ...pair(line, openPath(armhole)),
    line(openPath(edge('458 352, 500 368, 540 372'))),
    dart('M 512 388 L 516 362'),
    line('M 600 220 L 600 300'),
    line(openPath(part(waist, 5, 8))),
    ...pleatLines.map(([top, bottom]) => pleat(`M ${top} 491 L ${bottom} 1392`)),
  ],
};

/* Back: the pallu falls from the wearer's left shoulder (screen left). */
const backNeck = symmetric(edge('540 124 @92, 548 200, 574 244, 600 252 @0'));
const blouseBackHem = symmetric(edge('456 382, 520 384, 574 384.8, 600 385 @0'));
const backWaist = symmetric(edge('470 488, 530 489.5, 588 489.97, 600 490 @0'));
const midriff = edge('456 382, 470 488');
const palluInner = edge('540 124 @98, 543 200, 556 300, 574 384.8, 588 489.97, 620 750, 668 1096');
const palluEnd = edge('421 1080, 540 1090, 668 1096');
const palluOuter = [
  reverse(part(bodySide, 0, 4)),
  reverse(midriff),
  reverse(blouseSide),
  reverse(armhole),
  reverse(shoulder),
];
const palluBack = closedPath(
  shoulder,
  armhole,
  blouseSide,
  midriff,
  part(bodySide, 0, 4),
  palluEnd,
  reverse(palluInner),
);
const palluTassels = [448, 484, 520, 556, 592, 628].flatMap((x) => {
  const y = 1080 + ((x - 421) / 247) * 16;
  return [
    tie(`M ${x} ${y} L ${x} ${y + 14}`),
    line(
      `M ${x} ${y + 14} C ${x - 5} ${y + 22} ${x - 5} ${y + 38} ${x} ${y + 46} C ${x + 5} ${y + 38} ${x + 5} ${y + 22} ${x} ${y + 14} Z`,
    ),
  ];
});
const back = {
  silhouette: closedPath(
    ...leftOutline,
    midriff,
    bodySide,
    hem,
    mirror(bodySide),
    part(backWaist, 6, 2),
    part(palluInner, 4, 3),
    part(blouseBackHem, 2, 6),
    ...rightOutline,
    reverse(backNeck),
  ),
  regions: [
    region('blouse-sleeves', sleeves),
    region(
      'blouse',
      symmetricRing([
        reverse(part(backNeck, 0, 3)),
        shoulder,
        armhole,
        blouseSide,
        part(blouseBackHem, 0, 3),
      ]),
    ),
    region('body', body(backWaist)),
    region('pallu', palluBack, { grain: -3, warp: drape(86, 0.25) }),
  ],
  borders: [
    band('top-border', openPath(palluInner), 'right', ['pallu']),
    band('bottom-border', openPath(hem), 'left', ['body']),
    band('bottom-border', openPath(...palluOuter), 'right', ['pallu']),
    band('pallu-border', openPath(palluEnd), 'left', ['pallu']),
  ],
  folds: [
    valley(openPath(edge('488 150, 500 400, 500 700, 498 1084')), 0.5, 22),
    ridge(openPath(edge('514 142, 530 400, 546 700, 566 1088')), 0.4, 20),
    valley(openPath(edge('530 146, 552 420, 580 720, 616 1092')), 0.45, 20),
    valley(openPath(edge('462 320, 462 600, 452 1082')), 0.35, 22),
    ...bodyFolds,
    ...bodyFolds.map((f) => ({ ...f, path: mirrorPath(f.path) })),
  ],
  seams: [
    openPath(shift(part(blouseBackHem, 2, 6), 0, -7)),
    openPath(shift(sleeve.hem, 0, -8)),
    mirrorPath(openPath(shift(sleeve.hem, 0, -8))),
  ],
  details: [
    line(mirrorPath(openPath(armhole))),
    line(openPath(part(backWaist, 2, 6))),
    tie('M 594 252 L 590 300'),
    tie('M 606 252 L 610 300'),
    ...palluTassels,
  ],
};

const MARIGOLD = '#f4cf1f';
const MADDER = '#b2412b';
const PLUM = '#5a1f7a';
const LEAF = '#4f8a2f';

export const saree = defineGarment({
  id: 'saree',
  name: 'Saree',
  category: 'Drapes',
  description:
    'Nivi-draped saree with front pleats and a pallu over the left shoulder, worn with a short-sleeved blouse.',
  regions: [
    { id: 'body', label: 'Saree body', group: 'drape' },
    { id: 'pleats', label: 'Pleats', group: 'drape' },
    { id: 'pallu', label: 'Pallu', group: 'drape' },
    { id: 'blouse', label: 'Blouse', group: 'body' },
    { id: 'blouse-sleeves', label: 'Blouse sleeves', group: 'sleeves' },
  ],
  borders: [
    { id: 'top-border', label: 'Top border' },
    { id: 'bottom-border', label: 'Bottom border' },
    { id: 'side-border', label: 'Pleat border' },
    { id: 'pallu-border', label: 'Pallu cross border' },
  ],
  views: { front, back },
  defaults: {
    palette: [MARIGOLD, MADDER, PLUM, '#ef7d1a', LEAF, '#fbe9a0', '#2a1036'],
    regions: {
      body: dyed(MARIGOLD, [
        print('paisley-droplet', {
          size: 22,
          spacingX: 40,
          spacingY: 40,
          colors: { primary: MADDER, secondary: MADDER, accent: '#ef7d1a', ink: MADDER },
        }),
      ]),
      pleats: dyed(MARIGOLD, [
        print('paisley-droplet', {
          size: 22,
          spacingX: 40,
          spacingY: 40,
          colors: { primary: MADDER, secondary: MADDER, accent: '#ef7d1a', ink: MADDER },
        }),
      ]),
      pallu: dyed(PLUM, [
        print('paisley-mughal', {
          repeat: 'half-drop',
          size: 96,
          spacingX: 22,
          spacingY: 18,
          colors: { primary: '#ef7d1a', secondary: MARIGOLD, accent: LEAF, ink: '#fbe9a0' },
        }),
      ]),
      blouse: dyed(PLUM),
      'blouse-sleeves': dyed(PLUM),
    },
    borders: {
      'bottom-border': border({
        width: 64,
        background: '#9b2f1f',
        line: MARIGOLD,
        layers: [
          borderMotif('paisley-vine', {
            size: 0.85,
            spacing: 8,
            colors: { primary: '#ef7d1a', secondary: MADDER, accent: LEAF, ink: '#2a1036' },
          }),
        ],
      }),
      'top-border': border({
        width: 24,
        background: MARIGOLD,
        line: MADDER,
        lineWidth: 1.5,
        layers: [
          borderMotif('ajrakh-kangura', {
            size: 0.7,
            colors: { primary: MADDER, secondary: PLUM },
          }),
        ],
      }),
      'side-border': border({
        width: 30,
        background: '#9b2f1f',
        line: MARIGOLD,
        layers: [
          borderMotif('paisley-buta', {
            size: 0.75,
            rotation: 90,
            colors: { primary: '#ef7d1a', secondary: MADDER, accent: LEAF },
          }),
        ],
      }),
      'pallu-border': border({
        width: 60,
        background: '#2a1036',
        line: MARIGOLD,
        layers: [
          borderMotif('kalamkari-lotus', {
            size: 0.8,
            colors: { primary: '#ef7d1a', secondary: MARIGOLD, accent: LEAF, ink: '#fbe9a0' },
          }),
        ],
      }),
    },
    fabric: { textureId: 'silk', intensity: 0.45 },
  },
});
