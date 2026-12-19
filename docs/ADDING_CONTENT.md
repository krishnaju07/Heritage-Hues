# Adding content

All content is pure data in `src/assets/`. The library, inspector and frame chooser read these arrays, so a new
entry appears once it is in its barrel. Numbers must stay inside `LIMITS` (`src/constants/index.js`). Colours are
hex. After every change, run:

```bash
npm test -- src/assets src/model/catalog.integration.test.js
```

To look at the result: with `npm run dev` running, open `/lab.html?view=library-prints`, `library-motifs`,
`library-borders` or `frames-gallery`.

## Print preset

Add to `LOOK_PRESETS` or `CLASSIC_PRESETS` in `src/assets/prints/collection.js`:

```js
preset('ajrakh-indigo-jaal', 'Indigo jaal', 'ajrakh',
  'The classic Ajrakh field: madder lattice with stars and rosettes on indigo.', '#1f2c55', [
  printLayer('ajrakh-jaal-lattice', { size: 170, spacingX: 0, spacingY: 0,
    colors: { primary: '#a3262a', secondary: '#a3262a', accent: '#f3ead8', ink: '#0f1430' } }),
]),
```

- Arguments: id, name, family, description (over 20 characters), base colour, then 1–4 layers.
- `family` is one of `look`, `ajrakh`, `kalamkari`, `paisley`, `floral`, `geometric`.
- `printLayer(motifId, options)` (`src/assets/prints/_layer.js`) fills every other field from `LIMITS` defaults.
- The cell is the motif box plus the spacing. Layers that interleave should share a repeat type and cell, and
  differ by offset.

Checked by `src/assets/prints/prints.test.js`: keys, existing motifs, `LIMITS`, and any `borderPresetId`.

## Motif

Add a `defineMotif` call to `src/assets/motifs/<family>/*.js`, then add it to that family's `index.js` array:

```js
export const geometricDot = defineMotif({
  id: 'geometric-dot',                 // kebab-case, starts with the category
  name: 'Ringed dot',
  category: 'geometric',
  tags: ['dot', 'polka', 'bindi', 'circle', 'spot', 'filler'],   // at least 3
  size: [100, 100],                    // viewBox; shapes stay inside it
  defaultColors: { primary: '#1f2c55', secondary: '#f3ead8', accent: '#c9a24a', ink: '#191513' },
  origin: 'The bindi dot: a plain polka for scatter and grid fields, with an optional inner ring.',
  shapes: [
    fill(circle(50, 50, 48), 'primary'),
    fill([circle(50, 50, 33), circle(50, 50, 27)], 'secondary', { fillRule: 'evenodd' }),
    fill(circle(50, 50, 11), 'accent'),
  ],
});
```

- Builders come from `src/assets/motifs/_build/index.js`: shapes (`circle`, `polygon`, `star` …), curves
  (`petal`, `leaf`, `paisley` …) and paint (`fill`, `line`, `inked`, `layered`).
- Paint only with the four slots: `primary`, `secondary`, `accent`, `ink`.
- `tileable: true` means the motif repeats seamlessly; it must be square. `continuous: true` means it joins along x,
  which border strips need.

Checked by `src/assets/motifs/motifs.test.js` and `defineMotif`, which throws at load.

## Border preset

Add to `src/assets/borders/ajrakh.js`, `kalamkari.js` or `classic.js`:

```js
borderPreset({
  id: 'classic-zari-line', name: 'Zari line', family: 'classic',
  description: 'A narrow woven-gold edge: two zari rules with a beaded thread between.',
  width: 20, background: null,
  outer: edgeLine(ZARI, 3, 1), inner: edgeLine(ZARI, 1.5, 1),
  layers: [['geometric-dot', { size: 0.2, spacing: 5, offset: 0.06, colors: all(ZARI) }]],
}),
```

- `edgeLine(false)` hides a line; `background: null` lets the print show through.
- Layer `size` is a fraction of the band width. `offset` runs from −0.5 (outer edge) to 0.5 (inner edge).
- A layer with `spacing: 0` must use `mode: 'strip'`, with a `continuous` motif.
- Keep to the three families; the UI groups borders by a fixed list.

Checked by `src/assets/borders/borders.test.js`.

## Palette (colour story)

Add to `PALETTES` in `src/assets/palettes.js`:

```js
{
  id: 'look-01-pink-cape',
  name: 'The Pink Cape',
  description: 'Rani pink Ajrakh silk with marigold, indigo and leaf green, worn over ivory.',
  colors: ['#c8234a', '#e2557a', '#7a1630', '#ea8a3a', '#e9b84f', '#3d5c9e', '#3f8a6c', '#f1ece3'],
},
```

- 6–10 unique lowercase hex colours, and a description over 20 characters.
- Never use the logo terracotta `#b05c37`.
- Set `source: 'look-NN'` only on a look's own palette; the test expects exactly one per look.

Checked by `src/assets/palettes.test.js`.

## Keepsake frame

A frame is a garment definition with `kind: 'frame'`, in `src/assets/garments/frames/`. Copy `magnet.js`:

```js
import { frameDefaults, storyPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';

const bounds = frameBounds('magnet');            // exact format aspect, centred, 90-unit margin
const corner = Math.round(bounds.width * 0.055);

export const magnet = defineFrame({
  id: 'frame-magnet',
  name: 'Magnet',
  formatId: 'magnet',                            // an id in src/assets/keepsakes/formats.js
  sizeLabel: '3 × 3 in',
  description: 'A square keepsake with softly rounded corners, for the fridge or a pin board.',
  bounds,
  views: frameViews({ bounds, corner }),
  defaults: frameDefaults({
    print: 'archive-06',                         // print preset on the field
    border: 'ajrakh-kangura-border',             // border preset on edge-border
    palette: storyPalette('look-02-gilded-tailoring'),
  }),
});
```

- **Window.** Pass `panel: rectOutline(insetRect(bounds, { top, right, bottom, left }))` to `frameViews`. That adds
  the `panel` region and `panel-border` slot. Then give `frameDefaults` a `panel` (a `dyed(color, prints)` region
  style) and a `panelBorder` preset id. See `miniPrint.js`.
- **New format.** `formatId` must exist in `KEEPSAKE_FORMATS` first (`src/assets/keepsakes/formats.js`). Add it
  there, and to the size table in `formats.test.js`.
- **Register.** Add the frame to `FRAMES` in `src/assets/garments/frames/index.js`; its order is the chooser order.

Bad preset, palette or format ids throw when the module loads. `src/engine/export/frame.test.js` and
`src/features/experience/lib/frameChoices.test.js` cover export sizes and the chooser. There is no per-frame
geometry test yet, so check new frames in `/lab.html?view=frames-gallery`.
