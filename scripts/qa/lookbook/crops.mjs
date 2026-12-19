/**
 * Crop rectangles for the lookbook photographs, in page pixels of the 1920 × 1080 page images of
 * Rupa V, "Hues Collection 1 — Where Ajrakh Meets Kalamkari".
 *
 * The PDF burned its copy onto the photographs (look title and description over the hero, FABRIC /
 * DETAILS over the portrait). Every rectangle below was measured against those text blocks so the
 * crop holds none of it, then reviewed by eye for framing. Each look page has the same four plates:
 *   hero      the full-height photograph on the left (narrowed or trimmed to clear the copy)
 *   portrait  top-right (its left part, which carries FABRIC / DETAILS, is dropped)
 *   detail    bottom-left of the right column (no copy)
 *   walk      bottom-right (no copy)
 * The detected photo bounds are noted per page; crops sit 3–4 px inside them to drop edge
 * anti-aliasing and the archive swatches' drop shadows.
 */

/** @typedef {{ x: number, y: number, w: number, h: number }} Rect */
/** @typedef {{ number: string, page: string, hero: Rect, portrait: Rect, detail: Rect, walk: Rect }} LookCrop */

/** @type {LookCrop[]} */
export const LOOK_CROPS = [
  {
    // page03 photos: hero 44–894 × 0–1080 · portrait 1038–1884 × 50–506 · detail 1038–1448 × 588–1080
    // · walk 1476–1884 × 588–1080. Copy: title + description x ≤ 343 (y ≤ 226); FABRIC/DETAILS x ≤ 1268.
    number: '01',
    page: 'page03',
    hero: { x: 350, y: 0, w: 540, h: 1080 },
    portrait: { x: 1276, y: 54, w: 604, h: 448 },
    detail: { x: 1042, y: 592, w: 402, h: 484 },
    walk: { x: 1480, y: 592, w: 400, h: 484 },
  },
  {
    // page04: hero 22–894 · portrait 1002–1892 × 44–508 · detail 1002–1428 × 588–1080 · walk 1460–1894.
    // Copy: title x ≤ 352, y ≤ 38; description x ≤ 318, y ≤ 200; FABRIC/DETAILS x ≤ 1300.
    number: '02',
    page: 'page04',
    hero: { x: 324, y: 44, w: 506, h: 1036 },
    portrait: { x: 1304, y: 48, w: 584, h: 456 },
    detail: { x: 1006, y: 592, w: 418, h: 488 },
    walk: { x: 1464, y: 592, w: 426, h: 488 },
  },
  {
    // page05: hero 28–924 · portrait 986–1892 × 44–514 · detail 988–1424 × 574–1064 · walk 1454–1892.
    // Copy: title x ≤ 366, y ≤ 38; description x ≤ 320, y ≤ 225; FABRIC x ≤ 1228, DETAILS x ≤ 1310.
    number: '03',
    page: 'page05',
    hero: { x: 324, y: 44, w: 544, h: 1036 },
    portrait: { x: 1314, y: 48, w: 574, h: 462 },
    detail: { x: 992, y: 578, w: 428, h: 482 },
    walk: { x: 1458, y: 578, w: 430, h: 480 },
  },
  {
    // page06: hero 34–924 · portrait 978–1884 × 0–476 · detail 976–1396 × 530–994 · walk 1422–1884.
    // Copy: title x ≤ 422, y ≤ 48; description x ≤ 342, y ≤ 250; FABRIC/DETAILS x ≤ 1276.
    number: '04',
    page: 'page06',
    hero: { x: 346, y: 54, w: 574, h: 1026 },
    portrait: { x: 1280, y: 3, w: 600, h: 469 },
    detail: { x: 980, y: 534, w: 412, h: 456 },
    walk: { x: 1426, y: 534, w: 454, h: 456 },
  },
  {
    // page07: hero 30–922 · portrait 982–1890 × 0–516 · detail 982–1424 × 552–1076 · walk 1438–1890.
    // Copy: title x ≤ 392, y ≤ 48; description x ≤ 316, y ≤ 275; FABRIC/DETAILS x ≤ 1283.
    number: '05',
    page: 'page07',
    hero: { x: 320, y: 54, w: 526, h: 1026 },
    portrait: { x: 1288, y: 0, w: 598, h: 512 },
    detail: { x: 986, y: 556, w: 434, h: 516 },
    walk: { x: 1442, y: 556, w: 444, h: 516 },
  },
  {
    // page08: hero 30–908 · portrait 956–1890 × 0–510 · detail 960–1382 × 542–1062 · walk 1410–1890.
    // Copy sits bottom-left here: title x ≤ 376, y ≥ 818; description x ≤ 338, y ≥ 855;
    // FABRIC/DETAILS x ≤ 1265.
    number: '06',
    page: 'page08',
    hero: { x: 231, y: 0, w: 550, h: 812 },
    portrait: { x: 1270, y: 0, w: 616, h: 506 },
    detail: { x: 964, y: 546, w: 414, h: 512 },
    walk: { x: 1414, y: 546, w: 472, h: 512 },
  },
  {
    // page09: hero 36–912 · portrait 970–1888 × 0–508 · detail 966–1410 × 540–1080 · walk 1434–1886.
    // Copy bottom-left: title x ≤ 388, y ≥ 818; description x ≤ 333, y ≥ 855; FABRIC/DETAILS x ≤ 1268.
    number: '07',
    page: 'page09',
    hero: { x: 150, y: 0, w: 640, h: 810 },
    portrait: { x: 1274, y: 0, w: 610, h: 504 },
    detail: { x: 970, y: 544, w: 436, h: 536 },
    walk: { x: 1438, y: 544, w: 444, h: 536 },
  },
  {
    // page10: hero 38–920 · portrait 984–1890 × 4–524 · detail 984–1416 × 550–1064 · walk 1444–1888.
    // Copy: title x ≤ 363, y ≤ 45; description x ≤ 342, y ≤ 295; FABRIC/DETAILS x ≤ 1242.
    number: '08',
    page: 'page10',
    hero: { x: 346, y: 50, w: 506, h: 1030 },
    portrait: { x: 1250, y: 8, w: 636, h: 512 },
    detail: { x: 988, y: 554, w: 424, h: 506 },
    walk: { x: 1448, y: 556, w: 436, h: 504 },
  },
  {
    // page11: hero 30–918 · portrait 974–1894 × 0–506 · detail 972–1408 × 532–1066 · walk 1436–1894.
    // Copy: title x ≤ 342; description x ≤ 345, y ≤ 270; FABRIC/DETAILS x ≤ 1287.
    number: '09',
    page: 'page11',
    hero: { x: 349, y: 0, w: 487, h: 1080 },
    portrait: { x: 1292, y: 0, w: 598, h: 502 },
    detail: { x: 976, y: 536, w: 428, h: 526 },
    walk: { x: 1440, y: 536, w: 450, h: 526 },
  },
  {
    // page12: hero 40–916 · portrait 998–1880 × 28–524 · detail 998–1424 × 560–1068 · walk 1442–1880.
    // Copy: title x ≤ 332; description x ≤ 345, y ≤ 270; FABRIC/DETAILS x ≤ 1287.
    number: '10',
    page: 'page12',
    hero: { x: 349, y: 0, w: 504, h: 1080 },
    portrait: { x: 1292, y: 32, w: 584, h: 488 },
    detail: { x: 1002, y: 564, w: 418, h: 500 },
    walk: { x: 1446, y: 566, w: 430, h: 498 },
  },
];

/**
 * The ten Print Archive swatches on page02, without their "Pattern 0X" captions (which sit above
 * each swatch on the page background). Detected swatch bounds include a soft drop shadow on the
 * right and bottom, hence the larger inset on those sides.
 * @type {Array<{ number: string, page: string, rect: Rect }>}
 */
export const ARCHIVE_CROPS = [
  { number: '01', page: 'page02', rect: { x: 319, y: 199, w: 240, h: 226 } },
  { number: '02', page: 'page02', rect: { x: 605, y: 199, w: 244, h: 226 } },
  { number: '03', page: 'page02', rect: { x: 319, y: 475, w: 240, h: 222 } },
  { number: '04', page: 'page02', rect: { x: 605, y: 473, w: 244, h: 224 } },
  { number: '05', page: 'page02', rect: { x: 467, y: 741, w: 240, h: 224 } },
  { number: '06', page: 'page02', rect: { x: 1061, y: 199, w: 248, h: 228 } },
  { number: '07', page: 'page02', rect: { x: 1355, y: 199, w: 248, h: 228 } },
  { number: '08', page: 'page02', rect: { x: 1061, y: 473, w: 248, h: 224 } },
  { number: '09', page: 'page02', rect: { x: 1355, y: 473, w: 246, h: 224 } },
  { number: '10', page: 'page02', rect: { x: 1203, y: 741, w: 248, h: 226 } },
];

export const LOOK_IMAGE_KINDS = ['hero', 'portrait', 'detail', 'walk'];
