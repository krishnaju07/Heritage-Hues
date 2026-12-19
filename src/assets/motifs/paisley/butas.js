/*
 * Paisley butas. The buta (keri, ambi: the mango seed) travelled from Persian boteh to Kashmiri
 * shawls and Indian block prints; every variant here grows from one smooth body (curves.paisley)
 * drawn as nested insets so the bands stay concentric inside the curl.
 */
import {
  DYES,
  circle,
  defineMotif,
  dotsAlong,
  fill,
  inked,
  leaf,
  line,
  mirrored,
  paisley,
  paisleyHeart,
  paisleyPoint,
  petal,
  petalRing,
  sampleContour,
  scale,
  smooth,
  spiralPoints,
} from '../_build/index.js';

const HAIR = 0.9;

/** Nested inset bands: [[slot, inset, outlined?], …] over one paisley body. */
function bands(body, steps) {
  return steps.map(([slot, inset, outlined]) =>
    outlined ? inked(paisley({ ...body, inset }), slot, HAIR) : fill(paisley({ ...body, inset }), slot),
  );
}

/** Small spiral line set into the hook of the body. */
function hookCurl(body, r = 0.05) {
  const [hx, hy] = paisleyPoint(body, [0.215, -0.33]);
  return line(smooth(spiralPoints(hx, hy, { from: body.height * r, to: 1, turns: 1.2, start: 200, dir: 1, steps: 14 }), { closed: false }), 'ink', 0.9);
}

export const paisleyButa = defineMotif({
  id: 'paisley-buta',
  name: 'Buta',
  category: 'paisley',
  tags: ['buta', 'boteh', 'paisley', 'mango', 'classic', 'kashmiri'],
  size: [140, 200],
  defaultColors: DYES.paisley,
  origin: 'The buta, a flowering mango-seed form, is the signature of Kashmiri shawls and Mughal chintz.',
  shapes: (() => {
    const body = { x: 68, y: 104, height: 214 };
    const [hx, hy] = paisleyHeart(body);
    return [
      inked(paisley(body), 'primary', 1.2),
      fill(dotsAlong(paisley({ ...body, inset: 0.06 }), 46, 1.6), 'accent'),
      ...bands(body, [
        ['accent', 0.12],
        ['secondary', 0.19, true],
        ['primary', 0.34, true],
      ]),
      fill(dotsAlong(paisley({ ...body, inset: 0.27 }), 30, 1.2), 'ink'),
      inked(petalRing({ x: hx, y: hy + 6, count: 6, length: 20, width: 10, tip: 'round', belly: 0.6 }), 'accent', HAIR),
      fill(circle(hx, hy + 6, 4.6), 'secondary'),
      fill(circle(hx, hy + 6, 1.8), 'ink'),
      hookCurl(body),
    ];
  })(),
});

export const paisleyKeri = defineMotif({
  id: 'paisley-keri',
  name: 'Keri',
  category: 'paisley',
  tags: ['keri', 'mango', 'aam', 'paisley', 'plump', 'leaf'],
  size: [160, 190],
  defaultColors: { primary: '#d9892a', secondary: '#b8323a', accent: '#f3e6cc', ink: '#3a2414' },
  origin: 'Keri, the ripe mango itself, plump and stalked with a leaf, from Gujarati and Rajasthani prints.',
  shapes: (() => {
    const body = { x: 74, y: 104, height: 192, plump: 1.28, hook: 0.5 };
    const seed = { ...body, inset: 0.48 };
    const [hx, hy] = paisleyHeart(body);
    const stalk = leaf({ x: 122, y: 44, length: 44, width: 18, angle: 58, bend: -0.12 });
    const chevrons = sampleContour(smooth([[hx - 4, hy + 34], [hx, hy], [hx + 6, hy - 30]], { closed: false }), 5).map(({ x, y }) =>
      smooth([[x - 10, y + 6], [x, y], [x + 10, y + 6]], { closed: false }),
    );
    return [
      inked(stalk.outline, 'secondary', HAIR),
      line(stalk.midrib, 'ink', 0.7),
      inked(paisley(body), 'primary', 1.2),
      fill(dotsAlong(paisley({ ...body, inset: 0.07 }), 44, 1.7), 'accent'),
      ...bands(body, [
        ['accent', 0.14, true],
        ['primary', 0.22],
      ]),
      inked(paisley(seed), 'secondary', HAIR),
      line(chevrons, 'accent', 1.2),
    ];
  })(),
});

export const paisleyAmbi = defineMotif({
  id: 'paisley-ambi',
  name: 'Ambi',
  category: 'paisley',
  tags: ['ambi', 'paisley', 'flame', 'slender', 'look-04', 'buta'],
  size: [110, 200],
  defaultColors: { primary: '#ef7d22', secondary: '#3f9a7a', accent: '#f6d34a', ink: '#5a2414' },
  origin: 'The slender ambi with flame-like inner bands, printed in rows on the Crimson Lattice maxi.',
  shapes: (() => {
    const body = { x: 54, y: 102, height: 220, plump: 0.8, hook: 1.25 };
    const [hx, hy] = paisleyHeart(body);
    return [
      inked(paisley(body), 'secondary', HAIR),
      ...bands(body, [
        ['accent', 0.12],
        ['primary', 0.24, true],
        ['accent', 0.4],
        ['secondary', 0.54, true],
        ['primary', 0.68],
      ]),
      fill(dotsAlong(paisley({ ...body, inset: 0.06 }), 36, 1.3), 'primary'),
      fill(circle(hx, hy + 8, 3.4), 'ink'),
      hookCurl(body, 0.04),
    ];
  })(),
});

export const paisleyDroplet = defineMotif({
  id: 'paisley-droplet',
  name: 'Droplet buti',
  category: 'paisley',
  tags: ['droplet', 'buti', 'small paisley', 'filler', 'scatter', 'archive-10'],
  size: [60, 90],
  defaultColors: { primary: '#b0306a', secondary: '#e8a03a', accent: '#f6d6c0', ink: '#4a1430' },
  origin: 'A tiny droplet buti, strewn in half-drop rows across the yellow field of Print Archive 10.',
  shapes: (() => {
    const body = { x: 29, y: 47, height: 96, hook: 0.6 };
    const [hx, hy] = paisleyHeart(body);
    return [
      inked(paisley(body), 'primary', 1),
      fill(paisley({ ...body, inset: 0.3 }), 'accent'),
      fill(circle(hx, hy + 2, 5), 'secondary'),
    ];
  })(),
});

export const paisleyCrowned = defineMotif({
  id: 'paisley-crowned',
  name: 'Crowned ambi',
  category: 'paisley',
  tags: ['ambi', 'crowned', 'teardrop', 'kalgi', 'stripe', 'archive-08'],
  size: [100, 180],
  defaultColors: { primary: '#f7921e', secondary: '#c8187a', accent: '#fff6e0', ink: '#7a9a2a' },
  origin: 'An upright ambi with a fan crest (kalgi) of petals, the column motif of Print Archive 08.',
  shapes: (() => {
    const drop = mirrored([[50, 8, true], [61, 28], [73, 56], [79, 84], [75, 106], [63, 120], [50, 125]], 50);
    const centre = [50, 88];
    const crest = [100, 126, 153, 180, 207, 234, 260].map((a) => petal({ x: 50, y: 131, length: 21, width: 10, angle: a, tip: 'round', belly: 0.62 }));
    return [
      inked(drop, 'accent', 1.1),
      fill(scale(drop, 0.8, 0.82, ...centre), 'primary'),
      fill(scale(drop, 0.5, 0.52, centre[0], 96), 'secondary', { opacity: 0.32 }),
      line(smooth(spiralPoints(50, 92, { from: 13, to: 2, turns: 1.6, start: 0, dir: 1, steps: 18 }), { closed: false }), 'secondary', 1.1),
      fill(crest, 'secondary'),
      fill(circle(50, 131, 4), 'primary'),
      fill([circle(30, 162, 2.4), circle(50, 170, 3), circle(70, 162, 2.4)], 'secondary'),
      fill(dotsAlong(scale(drop, 0.9, 0.91, ...centre), 22, 1.1), 'ink'),
    ];
  })(),
});
