/*
 * Blouse — off-shoulder wrap bodice with a sweetheart neckline and banded
 * sleeves on the upper arm, from which floor-length cape panels fall, split
 * along the front of the arm to show their lining. Original design after
 * Look 01 "The Pink Cape": Ajrakh pink silk with a diamond-medallion border
 * running down the cape edges and a crimson lining.
 */
import { band, defineGarment, flare, line, pleat, region, ridge, valley } from './_build/define.js';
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
const side = edge('452 262, 450 312, 452 400, 458 476');
const hemHalf = edge('458 476, 530 480, 600 482 @0');
const bandTop = edge('452 262, 422 252, 388 248, 362 254');
const bandOuter = edge('362 254, 354 284, 350 310');
const capeOuter = edge('350 310, 330 480, 290 800, 240 1100, 196 1384');
const capeFlare = flare([600, 120], 0.4);
const mirrorFold = (f) => ({ ...f, path: mirrorPath(f.path) });
const pair = (make, d) => [make(d), make(mirrorPath(d))];
const sleeveGathers = [384, 410, 432].map((x, i) =>
  valley(
    openPath([
      [x - 18, 238 + i * 3],
      [x - 8, 272],
      [x, 306 + i * 2],
    ]),
    0.35,
    10,
  ),
);
const capeFolds = [
  valley(openPath(edge('366 330, 330 800, 286 1388')), 0.5, 36),
  ridge(openPath(edge('344 330, 300 800, 246 1386')), 0.4, 30),
  valley(openPath(edge('380 320, 356 800, 314 1396')), 0.35, 24),
];

/* Front: wrap bodice, band sleeves, capes with their lining. */
const bodiceTopHalf = edge('452 262, 492 246, 536 246, 572 262, 600 290');
const bandBottom = edge('350 310, 398 318, 440 320');
const bandInner = edge('440 320, 448 292, 452 262');
const capeHem = edge('196 1384, 280 1396, 364 1398');
const capeFront = edge('364 1398, 374 1100, 384 800, 394 500, 398 318');
const liningHem = edge('364 1398, 418 1397, 470 1392');
const liningInnerLow = edge('470 1392, 478 1100, 470 800, 458 476');
const liningInnerHigh = edge('458 476, 448 400, 440 320');
const sleeveFront = closedPath(bandTop, bandOuter, bandBottom, bandInner);
const capeFrontPanel = closedPath(capeOuter, capeHem, capeFront, part(bandBottom, 1, 0));
const capeLining = closedPath(
  reverse(capeFront),
  liningHem,
  liningInnerLow,
  liningInnerHigh,
  part(bandBottom, 2, 1),
);
const necklineFront = openPath(
  reverse(bandTop),
  bodiceTopHalf,
  mirror(bodiceTopHalf),
  mirror(reverse(bandTop)),
);
const capeEdgeFront = openPath(reverse(capeFront), reverse(capeHem));
const wrapLine = 'M 600 290 C 568 330 528 392 482 476';

const front = {
  silhouette: symmetricRing([
    reverse(bodiceTopHalf),
    bandTop,
    bandOuter,
    capeOuter,
    capeHem,
    liningHem,
    liningInnerLow,
    hemHalf,
  ]),
  regions: [
    region('cape-lining', compound(capeLining, mirrorPath(capeLining)), {
      warp: capeFlare,
      shade: 0.45,
    }),
    region('cape', compound(capeFrontPanel, mirrorPath(capeFrontPanel)), { warp: capeFlare }),
    region('front', symmetricRing([reverse(bodiceTopHalf), part(side, 0, 3), hemHalf])),
    region('right-sleeve', sleeveFront, { grain: 30 }),
    region('left-sleeve', mirrorPath(sleeveFront), { grain: -30 }),
  ],
  borders: [
    band('neckline-border', necklineFront, 'right', ['front', 'left-sleeve', 'right-sleeve']),
    band('sleeve-border', openPath(bandBottom), 'left', ['left-sleeve', 'right-sleeve']),
    band('sleeve-border', mirrorPath(openPath(bandBottom)), 'left', [
      'left-sleeve',
      'right-sleeve',
    ]),
    band('hem-border', openPath(symmetric(hemHalf)), 'left', ['front']),
    band('cape-border', capeEdgeFront, 'right', ['cape']),
    band('cape-border', mirrorPath(capeEdgeFront), 'right', ['cape']),
  ],
  folds: [
    ...sleeveGathers,
    ...sleeveGathers.map(mirrorFold),
    ...capeFolds,
    ...capeFolds.map(mirrorFold),
    valley(openPath(edge('458 400, 520 360, 590 300')), 0.5, 16),
    ridge(openPath(edge('458 420, 530 380, 604 316')), 0.4, 14),
    valley(openPath(edge('460 444, 540 404, 620 340')), 0.45, 16),
    ridge(openPath(edge('462 462, 552 426, 640 368')), 0.35, 14),
    valley(openPath(edge('420 1000, 440 1200, 446 1392')), 0.4, 26),
  ],
  seams: [
    openPath(offsetEdge(bodiceTopHalf, -5)),
    mirrorPath(openPath(offsetEdge(bodiceTopHalf, -5))),
    openPath(shift(symmetric(hemHalf), 0, -8)),
  ],
  details: [
    line(wrapLine),
    ...pair(line, openPath(bandBottom)),
    ...pair(pleat, 'M 742 462 C 700 420 666 384 640 352'),
    ...pair(pleat, 'M 746 432 C 708 400 682 372 664 340'),
    line(openPath(liningInnerHigh)),
    line(mirrorPath(openPath(liningInnerHigh))),
  ],
};

/* Back: straight off-shoulder back, zip, capes falling to the floor. */
const backTopHalf = edge('452 262, 520 252, 600 250 @0');
const bandBottomBack = edge('350 310, 398 316, 450 312');
const capeHemBack = edge('196 1384, 380 1398, 566 1392');
const capeInnerBack = edge('566 1392, 540 1100, 500 800, 458 476');
const sleeveBack = closedPath(bandTop, bandOuter, bandBottomBack, reverse(part(side, 0, 1)));
const capeBackPanel = closedPath(
  reverse(bandBottomBack),
  capeOuter,
  capeHemBack,
  capeInnerBack,
  reverse(part(side, 1, 3)),
);
const capeEdgeBack = openPath(capeHemBack, capeInnerBack, reverse(part(side, 1, 3)));
const backCapeFolds = [
  valley(openPath(edge('400 330, 400 800, 380 1396')), 0.5, 40),
  ridge(openPath(edge('370 330, 350 800, 300 1394')), 0.4, 36),
  valley(openPath(edge('430 480, 450 900, 470 1396')), 0.45, 34),
  ridge(openPath(edge('446 600, 486 1000, 520 1394')), 0.35, 30),
];
const back = {
  silhouette: symmetricRing([
    reverse(backTopHalf),
    bandTop,
    bandOuter,
    capeOuter,
    capeHemBack,
    capeInnerBack,
    hemHalf,
  ]),
  regions: [
    region('back', symmetricRing([reverse(backTopHalf), part(side, 0, 3), hemHalf])),
    region('cape', compound(capeBackPanel, mirrorPath(capeBackPanel)), { warp: capeFlare }),
    region('left-sleeve', sleeveBack, { grain: 30 }),
    region('right-sleeve', mirrorPath(sleeveBack), { grain: -30 }),
  ],
  borders: [
    band(
      'neckline-border',
      openPath(reverse(bandTop), symmetric(backTopHalf), mirror(reverse(bandTop))),
      'right',
      ['back', 'left-sleeve', 'right-sleeve'],
    ),
    band('sleeve-border', openPath(bandBottomBack), 'left', ['left-sleeve', 'right-sleeve']),
    band('sleeve-border', mirrorPath(openPath(bandBottomBack)), 'left', [
      'left-sleeve',
      'right-sleeve',
    ]),
    band('hem-border', openPath(symmetric(hemHalf)), 'left', ['back']),
    band('cape-border', capeEdgeBack, 'left', ['cape']),
    band('cape-border', mirrorPath(capeEdgeBack), 'left', ['cape']),
  ],
  folds: [
    ...sleeveGathers,
    ...sleeveGathers.map(mirrorFold),
    ...backCapeFolds,
    ...backCapeFolds.map(mirrorFold),
  ],
  seams: [
    openPath(offsetEdge(symmetric(backTopHalf), -5)),
    openPath(shift(symmetric(hemHalf), 0, -8)),
  ],
  details: [line('M 600 250 L 600 482'), ...pair(line, openPath(bandBottomBack))],
};

const PINK = '#d8336f';
const CRIMSON = '#b3123f';
const MARIGOLD = '#f2a516';

export const blouse = defineGarment({
  id: 'blouse',
  name: 'Cape blouse',
  category: 'Tops',
  description:
    'Off-shoulder wrap bodice with banded sleeves and floor-length cape panels split to show their lining.',
  regions: [
    { id: 'front', label: 'Front bodice', group: 'body' },
    { id: 'back', label: 'Back bodice', group: 'body' },
    { id: 'left-sleeve', label: 'Left sleeve band', group: 'sleeves' },
    { id: 'right-sleeve', label: 'Right sleeve band', group: 'sleeves' },
    { id: 'cape', label: 'Cape', group: 'drape' },
    { id: 'cape-lining', label: 'Cape lining', group: 'drape' },
  ],
  borders: [
    { id: 'neckline-border', label: 'Neckline border' },
    { id: 'sleeve-border', label: 'Sleeve band edge' },
    { id: 'hem-border', label: 'Waist band' },
    { id: 'cape-border', label: 'Cape border' },
  ],
  views: { front, back },
  defaults: {
    palette: [PINK, CRIMSON, MARIGOLD, '#2f6fa8', '#3f8f5a', '#f6e3ea', '#4a1030'],
    regions: {
      ...Object.fromEntries(
        ['front', 'back', 'left-sleeve', 'right-sleeve', 'cape'].map((id) => [
          id,
          dyed(PINK, [
            print('ajrakh-carnation-roundel', {
              repeat: 'half-drop',
              size: 58,
              spacingX: 26,
              spacingY: 22,
              colors: {
                primary: MARIGOLD,
                secondary: '#2f6fa8',
                accent: '#3f8f5a',
                ink: '#4a1030',
              },
            }),
          ]),
        ]),
      ),
      'cape-lining': dyed(CRIMSON),
    },
    borders: {
      'cape-border': border({
        width: 70,
        line: MARIGOLD,
        layers: [
          borderMotif('ajrakh-star-in-square', {
            size: 0.85,
            spacing: 12,
            colors: { primary: MARIGOLD, secondary: '#2f6fa8', accent: '#3f8f5a', ink: '#4a1030' },
          }),
        ],
      }),
      'hem-border': border({
        width: 30,
        line: MARIGOLD,
        layers: [
          borderMotif('ajrakh-chevron', {
            size: 0.7,
            colors: { primary: MARIGOLD, secondary: '#2f6fa8' },
          }),
        ],
      }),
      'neckline-border': border({ width: 12, background: '#a3123c' }),
      'sleeve-border': border({ width: 12, background: '#a3123c' }),
    },
    fabric: { textureId: 'silk', intensity: 0.4 },
  },
});
