# HUES Atelier — Architecture & Contracts

This document is the contract between modules. Code that crosses a module boundary must use only what is
written here; if a module needs something extra, it adds it (additively) and records it in §19 "As built".

Sources: functional reference `docs/reference/hues-studio.html` (garment picker, motif library, motif upload,
repeat layout, fabric palette, motif colour/scale/spacing, border on/off/placement/width/colour/upload, PNG export
— every one of these survives here, expanded). Creative reference: Rupa V, *Hues Collection 1 — Where Ajrakh Meets
Kalamkari* (10 looks + "The Print Archive" of 10 patterns; ivory pages, gold Playfair serif, concrete photography).

**Product framing (client notes and decisions, 19 Dec 2026).** Brand: **Heritage Hues by Nilaya Creative**; the
design tool is **the Atelier** (names in `src/config/brand.js`, never hard-coded). Visitors are not buying garments
or fabric: they experiment with garments, motifs, colourways, scale and spacing, then keep the result as a
**keepsake**: bookmark, mini frame print, postcard, phone wallpaper, social card, magnet, A5/A4 art print. Launch
(a 1–2 month trial): every digital keepsake is a free, open download with a small brand mark; no email gate; no
payments. Print-ready 300 dpi PDF keepsakes are built but hidden behind `FEATURES.printReadyKeepsakes` (false).
Professional outputs (pattern tile, border artwork, collection presentation) stay available for designers.

---

## 1. Principles

1. **One document, one renderer.** A project is one JSON document (§4). A single pure engine (§8) draws it —
   for the live canvas, thumbnails and every export — so the PNG matches the preview.
2. **Layering (imports only point down):**
   `utils, constants → assets (pure data) → engine (pure, no React) → model → services → stores → hooks →
   components → features → app`. `engine` never imports React, stores or services. `assets` never import the
   engine (pure data; small path-builder helpers inside `assets/**/_build/` are allowed).
3. **Honest realism.** Garments are illustrated technical flats rendered with fold displacement, shading, sheen and
   procedural fabric texture. They are presented as illustrated flats — never claimed to be photographs.
4. **Every control works.** No decorative buttons. If a feature is not built, its control does not exist.
5. **Validate at boundaries.** URL params, storage reads, uploads and imported files are validated and sanitised
   (`model/validate.js`, `services/uploads`). Internals trust validated data.
6. **Small modules.** One component per file, files under ~350 lines, intention-revealing names, JSDoc on public
   functions. No duplicated logic: shared helpers live in `utils`, `engine` or `hooks`.

## 2. Folder structure & ownership

```
src/
  main.jsx, app/            App, router, providers, error boundary            [orchestrator → shell wave]
  styles/index.css          tokens (light + dark)                              [orchestrator]
  utils/                    cn, ids, math, errors, text, imageSrc               [orchestrator]
  config/brand.js           BRAND names, TITLE_SUFFIX, FEATURES flags           [orchestrator]
  constants/                enums & limits (§4.6)                               [orchestrator]
  assets/
    garments/               10 garment definitions (§5)                         [garments]
    motifs/                 motif library (§6)                                  [library]
    borders/                border presets (§7.1)                               [library]
    prints/                 print presets incl. "Print Archive 01–10" (§7.2)    [library]
    textures/               fabric texture definitions (§7.3)                   [library]
    palettes.js             colour stories (§7.4)                               [library]
    lookbook/               PDF collection: photos (webp) + metadata (§7.5)     [lookbook]
  engine/
    geometry/ color/ motif/ pattern/ border/                                     [engine-print]
    fabric/ garment/ export/                                                     [engine-render]
  model/                    factories, pure operations, validation (§9)         [state]
  services/                 storage, uploads, autosave, thumbnails (§10)        [state]
  stores/                   zustand stores (§11)                                 [state]
  hooks/                    generic hooks (§12.3)                               [ui-kit]
  components/
    common/                 UI kit (§12)                                        [ui-kit]
    layout/site/            AppShell for Home/Projects/Collections              [collections wave 2]
    layout/studio/          editor top bar, panel frames                        [editor wave 2]
    canvas/ toolbar/        Konva design canvas, floating toolbar (§14)         [canvas wave 2]
    library/                left library panel (§15)                            [editor wave 2]
    inspector/              right properties inspector (§16)                    [inspector wave 2]
  features/
    projects/               Home, Projects list, NotFound, NewProjectDialog     [collections wave 2]
    editor/                 EditorPage, shortcuts, context menu, modes          [editor wave 2]
    collections/            Collections, Collection (grid + editorial)          [collections wave 2]
    export/                 Export Studio dialog                                [export wave 2]
  dev/                      lab (dev only): /lab.html?view=<name>               [everyone adds views]
```

A module owner may only edit files inside its own folders (plus new `src/dev/views/<module>*.jsx` lab views and
tests next to its code). Shared files (`constants`, `utils`, `styles`, `app/router.jsx`, this doc) are changed by
the orchestrator; owners ask for changes in their report ("Requests").

## 3. Units & coordinate systems

- **Garment units.** Every garment is authored on a 1200 × 1500 artboard (`ARTBOARD`, 4:5). Paths, motif
  positions, print sizes, border widths: all in garment units. Origin top-left, y down, angles in degrees,
  clockwise positive (canvas convention).
- **Render scale.** `scale` = device pixels per garment unit. Preview ≈ fit-to-viewport × devicePixelRatio (capped
  so the long side ≤ 2400 px while idle, ≤ 1400 px while dragging a slider). Export `scale` = 1…4 → 1200×1500 up to
  4800×6000.
- **Konva stage.** The stage shows the artboard at `zoom` with `pan`; Konva node coordinates are garment units
  (the artboard group is scaled), so instance x/y map 1:1 to the document.

## 4. Data model

All documents are plain JSON (no class instances, no functions). Factories in `model/factories.js` create them
with defaults; `model/validate.js` repairs or rejects anything read from storage/URLs/imports.

### 4.1 Source (what a print layer, border layer or placed motif draws)

```js
/** @typedef {{ kind: 'motif', motifId: string } | { kind: 'asset', assetId: string }} Source */
```
`motif` → built-in library motif (§6). `asset` → an uploaded image or SVG from the user library (§10.2).

### 4.2 Project (one look / one garment design)

```js
/** @typedef {object} Project
 * @property {1} schemaVersion
 * @property {string} id               'prj_…'
 * @property {string} name             ≤ CAPS.projectNameLength
 * @property {string} garmentId        §5 id
 * @property {string|null} collectionId
 * @property {LookMeta} look
 * @property {string[]} palette        colour story swatches (hex), ≤ CAPS.paletteSize
 * @property {Record<string, RegionStyle>} regions   keyed by garment region id (§5)
 * @property {Record<string, BorderStyle>} borders   keyed by garment border slot id (§5)
 * @property {{ front: MotifInstance[], back: MotifInstance[] }} motifs   array order = z order (bottom → top)
 * @property {{ textureId: string, intensity: number }} fabric           §7.3
 * @property {{ folds: number, shadows: number, sheen: number }} realism  0…1 each
 * @property {{ background: string, color: string|null, shadow: boolean }} stage  background id from STAGE_BACKGROUNDS or 'custom'
 * @property {string} createdAt        ISO
 * @property {string} updatedAt        ISO
 */
/** @typedef {{ description: string, fabric: string, details: string, season: string|null, notes: string }} LookMeta */
```

### 4.3 RegionStyle & PrintLayer

```js
/** @typedef {object} RegionStyle
 * @property {boolean} visible
 * @property {string} color            base dye (hex)
 * @property {number} opacity          LIMITS.regionOpacity (sheer yokes etc.)
 * @property {PrintLayer[]} prints     drawn in order above the base colour, ≤ CAPS.printLayersPerRegion
 */
/** @typedef {object} PrintLayer
 * @property {string} id               'lyr_…'
 * @property {boolean} visible
 * @property {Source} source
 * @property {Partial<Record<'primary'|'secondary'|'accent'|'ink', string>>} colors   recolour; missing slot = motif default
 * @property {'grid'|'half-drop'|'brick'|'diamond'|'mirror'|'radial'|'single'|'scatter'} repeat
 * @property {number} size             motif box (long side) in garment units — LIMITS.printSize
 * @property {number} spacingX         horizontal gap — LIMITS.printSpacing
 * @property {number} spacingY         vertical gap — LIMITS.printSpacing
 * @property {number} rotation         each motif — LIMITS.printRotation
 * @property {number} angle            whole pattern, added to the region grain — LIMITS.printAngle
 * @property {number} offsetX          pattern phase — LIMITS.printOffset
 * @property {number} offsetY
 * @property {number} opacity
 * @property {string} blend            BLEND_IDS
 * @property {{ seed: number, density: number, jitter: number, randomRotation: boolean }} scatter   used when repeat = scatter
 * @property {{ count: number, rings: number, cx: number, cy: number }} radial  cx/cy 0…1 of region bounds; repeat = radial
 * @property {{ x: number, y: number }} single   0…1 of region bounds; repeat = single
 */
```

### 4.4 BorderStyle & BorderLayer

```js
/** @typedef {object} BorderStyle
 * @property {boolean} visible
 * @property {number} width            band thickness — LIMITS.borderWidth
 * @property {string|null} background  band ground colour, null = transparent (fabric shows through)
 * @property {number} opacity
 * @property {{ outer: BorderLine, inner: BorderLine }} lines   edge lines on each side of the band
 * @property {BorderLayer[]} layers    decorative layers, ≤ CAPS.borderLayers
 * @property {string|null} presetId    last applied preset (informational)
 */
/** @typedef {{ visible: boolean, width: number, color: string, inset: number }} BorderLine   inset = distance in from the band edge */
/** @typedef {object} BorderLayer
 * @property {string} id
 * @property {boolean} visible
 * @property {'motif'|'strip'} mode    motif = motifs placed along the path; strip = artwork stretched to the band height and tiled along it
 * @property {Source} source
 * @property {Partial<Record<'primary'|'secondary'|'accent'|'ink', string>>} colors
 * @property {number} size             motif height as a fraction of band width — LIMITS.borderMotifSize
 * @property {number} spacing          gap along the path, garment units — LIMITS.borderMotifSpacing
 * @property {number} rotation         relative to the path tangent
 * @property {number} offset           perpendicular position, −0.5 (outer edge) … 0.5 (inner edge)
 * @property {'repeat'|'alternate'|'mirror'} arrangement   alternate flips every other motif; mirror adds a reflected row
 * @property {number} opacity
 */
```

### 4.5 MotifInstance (individually placed motifs — "Individual motifs" layer)

```js
/** @typedef {object} MotifInstance
 * @property {string} id               'mtf_…'
 * @property {string} name
 * @property {Source} source
 * @property {Partial<Record<'primary'|'secondary'|'accent'|'ink', string>>} colors
 * @property {number} x  @property {number} y        centre, garment units
 * @property {number} width  @property {number} height
 * @property {number} rotation         degrees
 * @property {boolean} flipX  @property {boolean} flipY
 * @property {number} opacity  @property {string} blend
 * @property {boolean} locked  @property {boolean} visible
 * @property {string|null} groupId     instances sharing a groupId select and move together
 * @property {'garment'|'none'|string} clip   'garment' = clip to silhouette, 'none', or a region id
 */
```

### 4.6 Collections, assets, saved motifs

```js
/** @typedef {{ id: string, name: string, description: string, season: string|null, projectIds: string[], coverProjectId: string|null, createdAt: string, updatedAt: string }} Collection   'col_…' */
/** @typedef {object} Asset   user upload, 'ast_…'
 * @property {string} id  @property {string} name
 * @property {'raster'|'vector'} kind
 * @property {string} mime            image/png | image/jpeg | image/webp | image/svg+xml (original)
 * @property {string} [dataUrl]       raster: re-encoded PNG/WebP data URL (base64)
 * @property {string} [svg]           vector: sanitised SVG markup
 * @property {string[]} [colors]      vector: distinct colours found (recolour map keys)
 * @property {number} width  @property {number} height
 * @property {string} createdAt
 */
/** @typedef {{ id: string, name: string, source: Source, colors: object, createdAt: string }} SavedMotif   'sav_…' personal library entry */
```
Enums and numeric bounds: `src/constants/index.js` (`ARTBOARD`, `VIEWS`, `REPEAT_TYPES`, `BLEND_MODES`,
`COLOR_SLOTS`, `MOTIF_CATEGORIES`, `BORDER_ARRANGEMENTS`, `SEASONS`, `LIMITS`, `CAPS`, `UPLOAD_TYPES`,
`EXPORT_TARGETS`, `FABRIC_DEFAULT`, `REALISM_DEFAULT`, `STAGE_BACKGROUNDS`, `STORAGE_KEYS`, `SCHEMA_VERSION`).

## 5. Garment definitions — `src/assets/garments`

`index.js` exports `GARMENTS` (array, display order), `getGarment(id) → GarmentDef | null`, `GARMENT_IDS`.

```js
/** @typedef {object} GarmentDef
 * @property {string} id  @property {string} name  @property {string} category   'Drapes'|'Tops'|'Dresses'|'Outerwear'|'Sets'
 * @property {string} description      one line
 * @property {RegionMeta[]} regions     every editable region (union of both views)
 * @property {BorderSlotMeta[]} borders every border slot (union of both views)
 * @property {{ front: GarmentView, back: GarmentView }} views
 * @property {GarmentDefaults} defaults the "original" design: used by New project, Reset and Compare
 */
/** @typedef {{ id: string, label: string, group: 'body'|'sleeves'|'trims'|'drape' }} RegionMeta */
/** @typedef {{ id: string, label: string }} BorderSlotMeta */
/** @typedef {object} GarmentView
 * @property {string} silhouette        closed path d — outer outline of everything visible in this view
 * @property {ViewRegion[]} regions     draw order = array order (back pieces first)
 * @property {ViewBorder[]} borders
 * @property {Fold[]} folds
 * @property {string[]} seams           open path d strings (stitch lines)
 * @property {Detail[]} details         buttons, darts, pleat lines, ties …
 */
/** @typedef {object} ViewRegion
 * @property {string} id                RegionMeta id
 * @property {string} path              closed path d
 * @property {number} grain             print grain angle in degrees (sleeves follow the arm, etc.)
 * @property {Warp} warp                perspective-aware placement of prints in this region
 * @property {number} shade             0…1 ambient darkening (inner / far-side pieces, e.g. inside back neck = 0.35)
 */
/** @typedef {{ type: 'none' } | { type: 'flare', apex: [number, number], spread: number } | { type: 'drape', angle: number, amount: number }} Warp
 *  flare: prints fan out from apex (skirts, lehenga kalis, cape sleeves); spread 0…1.
 *  drape: prints follow pleats at `angle`, compressed by `amount` 0…1 (saree pleats, dupatta drape). */
/** @typedef {object} ViewBorder
 * @property {string} id                BorderSlotMeta id
 * @property {string} path              open centre-line path d, drawn in the direction of travel
 * @property {'left'|'center'|'right'} side   which side of the path the band sits (relative to travel)
 * @property {string[]} clip            region ids the band is clipped to (union)
 */
/** @typedef {{ path: string, kind: 'valley'|'ridge', strength: number, width: number }} Fold   width = falloff radius in garment units */
/** @typedef {{ kind: 'button', x: number, y: number, r: number } | { kind: 'line'|'dart'|'pleat'|'tie', path: string }} Detail */
/** @typedef {{ palette: string[], regions: Record<string, Partial<RegionStyle>>, borders: Record<string, Partial<BorderStyle>>, fabric?: object }} GarmentDefaults */
```

### 5.1 Required garments, regions and border slots (ids are the contract)

| id | regions (views) | border slots (views) |
|---|---|---|
| `saree` | `body` (F,B) · `pleats` (F) · `pallu` (F,B) · `blouse` (F,B) · `blouse-sleeves` (F,B) | `top-border` (F,B) · `bottom-border` (F,B) · `side-border` (F) · `pallu-border` (F,B) |
| `kurta` | `front-body` (F) · `back-body` (B) · `neckline` (F) · `collar` (F,B) · `left-sleeve` (F,B) · `right-sleeve` (F,B) · `cuffs` (F,B) · `placket` (F) | `bottom-border` (F,B) · `neckline-border` (F) · `sleeve-border` (F,B) · `placket-border` (F) |
| `lehenga` | `skirt` (F,B) · `kali-panels` (F,B) · `waistband` (F,B) · `choli` (F,B) · `choli-sleeves` (F,B) | `hem-border` (F,B) · `waist-border` (F,B) · `sleeve-border` (F,B) · `kali-border` (F,B) |
| `blouse` | `front` (F) · `back` (B) · `left-sleeve` (F,B) · `right-sleeve` (F,B) · `cape` (F,B) | `neckline-border` (F,B) · `sleeve-border` (F,B) · `hem-border` (F,B) · `cape-border` (F,B) |
| `maxi-dress` | `bodice` (F,B) · `yoke` (F,B) · `skirt` (F,B) · `left-sleeve` (F,B) · `right-sleeve` (F,B) · `cuffs` (F,B) · `belt` (F,B) | `hem-border` (F,B) · `yoke-border` (F,B) · `cuff-border` (F,B) · `slit-border` (F) |
| `jacket` | `front-left` (F) · `front-right` (F) · `back-body` (B) · `collar` (F,B) · `left-sleeve` (F,B) · `right-sleeve` (F,B) | `front-edge-border` (F) · `hem-border` (F,B) · `cuff-border` (F,B) · `collar-border` (F,B) |
| `blazer` | `front-body` (F) · `back-body` (B) · `lapels` (F) · `collar` (F,B) · `left-sleeve` (F,B) · `right-sleeve` (F,B) · `pockets` (F) | `lapel-border` (F) · `hem-border` (F,B) · `cuff-border` (F,B) · `pocket-border` (F) |
| `shirt` | `front-body` (F) · `back-body` (B) · `yoke` (B) · `collar` (F,B) · `placket` (F) · `left-sleeve` (F,B) · `right-sleeve` (F,B) · `cuffs` (F,B) · `pocket` (F) | `placket-border` (F) · `hem-border` (F,B) · `cuff-border` (F,B) · `collar-border` (F,B) |
| `dupatta` | `field` (F,B) · `end-panels` (F,B) | `long-borders` (F,B) · `end-borders` (F,B) |
| `jumpsuit` | `bodice` (F,B) · `waistband` (F,B) · `trousers` (F,B) · `left-sleeve` (F,B) · `right-sleeve` (F,B) | `neckline-border` (F,B) · `waist-border` (F,B) · `hem-border` (F,B) · `sleeve-border` (F,B) |

F = front view, B = back view. A garment may add more regions/slots; it may not drop or rename these.

## 6. Motif library — `src/assets/motifs`

`index.js` exports `MOTIFS` (array), `getMotif(id)`, `MOTIF_IDS`, `motifsByCategory(categoryId)`.

```js
/** @typedef {object} MotifDef
 * @property {string} id               kebab-case, e.g. 'ajrakh-eight-point-star'
 * @property {string} name             'Eight-point star'
 * @property {'ajrakh'|'kalamkari'|'floral'|'paisley'|'geometric'} category
 * @property {string[]} tags           search terms: 'star', 'jaal', 'lotus', 'peacock', 'buta' …
 * @property {[number, number]} size   viewBox width/height (the motif's intrinsic aspect)
 * @property {MotifShape[]} shapes     drawn in order
 * @property {Record<'primary'|'secondary'|'accent'|'ink', string>} defaultColors
 * @property {boolean} [tileable]      true if designed to butt seamlessly (lattices)
 * @property {string} [origin]         one line of craft context shown in the library tooltip
 */
/** @typedef {object} MotifShape
 * @property {string} d                path data in viewBox units
 * @property {'primary'|'secondary'|'accent'|'ink'|'none'} fill
 * @property {'primary'|'secondary'|'accent'|'ink'|'none'} [stroke]
 * @property {number} [strokeWidth]    viewBox units
 * @property {number} [opacity]
 * @property {'nonzero'|'evenodd'} [fillRule]
 */
```
Minimum library: Ajrakh ≥ 12 (eight-point star, rosette, jaal lattice, mihrab arch, chevron, trefoil, carnation
roundel, star-in-square, dot grid, kangura battlement, quatrefoil, hexagram…), Kalamkari ≥ 12 (lotus, tree of
life, peacock, parrot, flowering vine, mango-leaf, bird on branch, lotus pond, tendril scroll, bud spray, kalash,
elephant…), Floral ≥ 8, Paisley ≥ 8 (buta, keri, ambi variants, twin paisley, paisley in vine), Geometric ≥ 8.
All original vector artwork, recolourable through the four slots. Detail sufficient to hold up at 600 units.

**Required motif ids** (other modules reference these; more may be added):
- Ajrakh: `ajrakh-eight-point-star`, `ajrakh-rosette`, `ajrakh-jaal-lattice`, `ajrakh-mihrab`, `ajrakh-chevron`,
  `ajrakh-trefoil`, `ajrakh-carnation-roundel`, `ajrakh-star-in-square`, `ajrakh-dot-grid`, `ajrakh-kangura`,
  `ajrakh-quatrefoil`, `ajrakh-hexagram`
- Kalamkari: `kalamkari-lotus`, `kalamkari-tree-of-life`, `kalamkari-peacock`, `kalamkari-parrot`,
  `kalamkari-flowering-vine`, `kalamkari-mango-leaf`, `kalamkari-bird-on-branch`, `kalamkari-lotus-pond`,
  `kalamkari-tendril-scroll`, `kalamkari-bud-spray`, `kalamkari-kalash`, `kalamkari-elephant`
- Floral: `floral-marigold`, `floral-rose-buta`, `floral-jasmine-spray`, `floral-lily`, `floral-daisy-medallion`,
  `floral-hibiscus`, `floral-leaf-sprig`, `floral-bloom-roundel`
- Paisley: `paisley-buta`, `paisley-keri`, `paisley-ambi`, `paisley-twin`, `paisley-vine`, `paisley-feather`,
  `paisley-mughal`, `paisley-droplet`
- Geometric: `geometric-diamond-lattice`, `geometric-chevron-stripe`, `geometric-dot`, `geometric-ogee`,
  `geometric-hexagon`, `geometric-stripe`, `geometric-checker`, `geometric-zigzag`

## 7. Presets & content

### 7.1 Border presets — `src/assets/borders`
`BORDER_PRESETS` (array), `getBorderPreset(id)`. Each: `{ id, name, family: 'ajrakh'|'kalamkari'|'classic',
description, style: Omit<BorderStyle, 'visible'> }` — complete BorderStyle with layers referencing library motif
ids. ≥ 8 Ajrakh geometric borders and ≥ 8 Kalamkari botanical borders, plus ≥ 4 classic (zari line, temple,
scallop, picot). Required ids: `ajrakh-kangura-border`, `ajrakh-star-band`, `ajrakh-chevron-band`,
`kalamkari-vine-border`, `kalamkari-lotus-border`, `kalamkari-paisley-border`, `classic-zari-line`, `classic-temple`.

### 7.2 Print presets — `src/assets/prints`
`PRINT_PRESETS`, `getPrintPreset(id)`. Each: `{ id, name, family, archiveNumber?: '01'…'10', description,
color: string (region base), prints: Omit<PrintLayer,'id'>[] }`. Must include "Print Archive 01–10", recreated as
vector repeats from the PDF's Print Archive page (01 coral medallion lattice · 02 purple ogee damask · 03 green
cypress stripe · 04 magenta star rosette · 05 black radial medallion · 06 multicolour star tile · 07 lime peacock
cartouche · 08 cream paisley stripe · 09 purple paisley border field · 10 yellow dot field with paisley border),
plus ≥ 10 further presets. Archive preset ids are `archive-01` … `archive-10`.

### 7.3 Fabric textures — `src/assets/textures`
`TEXTURES`, `getTexture(id)`. Ids: `silk`, `cotton`, `linen`, `khadi`, `wool`, `velvet`, `chanderi`, `brocade`,
`denim`, `organza`. Each: `{ id, name, description, params: TextureParams }` — inputs for the procedural texture
generator in `engine/fabric`:
```js
/** @typedef {object} TextureParams
 * @property {'plain'|'twill'|'satin'|'basket'|'pile'|'sheer'|'jacquard'|'denim'} weave
 * @property {number} pitch          thread spacing in garment units (1.5 … 8)
 * @property {number} slub           0…1 irregular thick threads (khadi, linen)
 * @property {number} noise          0…1 fibre noise
 * @property {number} contrast       0…1 weave visibility
 * @property {{ strength: number, angle: number, width: number }} sheen   0…1, degrees, 0…1 (silk, satin, velvet)
 * @property {boolean} sheer         lets the stage show through slightly (chanderi, organza)
 * @property {number} [figureScale]  jacquard/brocade figure size in garment units
 */
```

### 7.4 Palettes — `src/assets/palettes.js`
`PALETTES`: colour stories `{ id, name, description, colors: string[6–10], source?: 'look-01' }` (the client's two
Nilaya stories keep their own counts, 9 and 5) — one per PDF look plus
classic dye palettes (indigo-madder Ajrakh, alizarin-black Kalamkari, natural ochre, temple gold…).
`FABRIC_SWATCHES`: the 10 base swatches from the reference mockup plus ≥ 14 more.

### 7.5 Lookbook — `src/assets/lookbook`
Static, read-only sample collection from the PDF. `SAMPLE_COLLECTION` = `{ id: 'col_where-ajrakh-meets-kalamkari',
slug: 'where-ajrakh-meets-kalamkari', name: 'Where Ajrakh Meets Kalamkari', subtitle: 'Sacred Geometry &
Hand-Drawn Lore', designer: 'Rupa V', intro, closing, looks: SampleLook[], archive: ArchivePattern[] }`.
```js
/** @typedef {object} SampleLook
 * @property {string} number            '01'
 * @property {string} title             'The Pink Cape'
 * @property {string} description       verbatim from the PDF
 * @property {string[]} fabric          ['Hand-block printed Ajrakh silk', 'Tailored cotton-linen']
 * @property {string[]} details
 * @property {string} season            SEASON_IDS
 * @property {{ hero: LookImage, portrait: LookImage, detail: LookImage, walk: LookImage }} images
 * @property {{ garmentId: string, name: string, design: object }} remix   partial Project (regions/borders/motifs/fabric/palette) the studio opens when someone remixes the look
 */
/** @typedef {{ src: string, width: number, height: number, alt: string }} LookImage  src = imported webp URL */
/** @typedef {{ number: string, name: string, image: LookImage, printPresetId: string }} ArchivePattern */
```

## 8. Engine — `src/engine` (pure, framework-free, canvas 2D)

Every function takes plain data. Canvas factories go through `engine/canvas.js` →
`createCanvas(width, height) → HTMLCanvasElement | OffscreenCanvas` (so tests can stub it). Results that are costly
are memoised with small LRU caches keyed by stable strings; callers never mutate returned canvases.

### 8.1 geometry `engine/geometry` [engine-print]
```js
parsePath(d) → Command[]                       // absolute commands: M L H V C S Q T A Z
flattenPath(d, { tolerance = 0.5 } = {}) → Array<{ points: Array<[number, number]>, closed: boolean }>
getPathBounds(d) → { x, y, width, height }
getPathLength(d) → number
samplePath(d, spacing, { start = 0 } = {}) → Array<{ x, y, angle /* radians, tangent */, distance }>
offsetPolyline(points, distance) → points      // + = left of travel; mitre-limited
getPath2D(d) → Path2D                          // cached; browser only
isPointInPath(d, x, y) → boolean               // Path2D + shared offscreen context; polygon fallback
getCentroid(d) → [x, y]
matrix: toMatrix({ x, y, rotation, scaleX, scaleY }) → [a, b, c, d, e, f], multiply(m1, m2), invert(m), applyMatrix(m, [x, y])
```
### 8.2 color `engine/color` [engine-print]
`parseColor`, `toHex`, `toRgba(color, alpha)`, `mix(a, b, t)`, `lighten`, `darken`, `luminance`,
`contrastRatio`, `isDark`, `readableInk(bg)` (`'#211c1a'` or `'#fbf8f2'`).

### 8.3 motif `engine/motif` [engine-print]
```js
createResolvers({ getAsset }) → Resolvers      // { getMotif (library), getAsset (user uploads) }
resolveSource(source, resolvers) → { kind: 'motif', motif } | { kind: 'raster', asset } | { kind: 'vector', asset } | null
getSourceAspect(source, resolvers) → number    // width / height; 1 when unknown
buildMotifSvg(motif, colors, { width, height } = {}) → string      // standalone <svg> markup
recolorSvg(svgMarkup, colorMap: Record<string, string>) → string    // for vector uploads
extractSvgColors(svgMarkup) → string[]                               // distinct hex fills/strokes
sourceKey(source, colors) → string
loadSourceImage(source, colors, pixelSize, resolvers) → Promise<CanvasImageSource>   // LRU(240), px bucketed up to 32…4096
peekSourceImage(source, colors, pixelSize) → CanvasImageSource | null                // sync cache read for render loops
```
Raster assets ignore `colors` except an optional single-colour tint: `colors.primary` on a raster asset tints
non-transparent pixels (`source-in`) — used to recolour monochrome uploads.

### 8.4 pattern `engine/pattern` [engine-print]
```js
computeTile(layer) → { width, height, placements: Placement[] }          // tiling repeats only
placeInBounds(layer, bounds) → Placement[]                               // radial | single | scatter (absolute garment units)
/** @typedef {{ x, y, rotation, flipX, flipY, scale }} Placement   centre point; scale multiplies layer.size */
renderTile(layer, image, pixelScale) → canvas                            // one seamless tile at px scale
paintPrintLayer(ctx, { layer, bounds, grain, warp, scale, image }) → void
  // ctx is already clipped to the region and set to garment-unit transform × scale by the caller.
  // Tiling repeats: CanvasPattern from renderTile with setTransform(angle = grain + layer.angle, offset).
  // Non-tiling: draws each placement. warp 'flare'/'drape' handled by drawing into a temp canvas and remapping.
exportTile(layer, { pixelSize, image, background }) → canvas             // pattern-tile export (square-ish, seamless)
```
Repeat definitions (motif box `bw × bh` = size `s` on the long side at the motif's aspect, gaps `gx`,`gy`; cell
`w = bw+gx`, `h = bh+gy`, so `w = s+gx` only for square motifs): **grid** one motif per w×h; **half-drop**
tile 2w×h, column 2 shifted h/2; **brick** tile w×2h, row 2 shifted w/2; **diamond** tile w×h with motifs at the
corners and the centre (rhombic lattice); **mirror** 2w×2h, motifs flipped X in odd columns and Y in odd rows;
**radial** `count` motifs on each of `rings` rings around (cx, cy), rotated to face outward + `rotation`;
**single** one motif at (x, y) of bounds; **scatter** seeded Poisson-disc-like scatter at `density`, positional
`jitter`, optional random rotation — deterministic for a given seed.

### 8.5 border `engine/border` [engine-print]
```js
buildBorderGeometry(viewBorder, width) → { centerline: points, bandPath: string /* closed d */, length: number, outerEdge: points, innerEdge: points }
paintBorder(ctx, { viewBorder, style, scale, getImage }) → void   // caller clips to the union of viewBorder.clip regions
  // order: band background → layers (motif mode: sampled along the centreline at size+spacing, rotated to the
  // tangent + rotation, offset perpendicular; strip mode: artwork stretched to band height, tiled along the curve
  // by slicing into tangent-aligned segments) → inner and outer lines
renderBorderStrip(style, { length, scale, getImage }) → canvas    // straight band (border export, library thumbnails)
/** getImage(layer, pixelSize) → CanvasImageSource | null */
```

### 8.6 fabric `engine/fabric` [engine-render]
```js
getFoldField(garmentId, viewId, view, { width, height, scale }) → FoldField   // cached
/** @typedef {{ width, height, shade: canvas /* multiply */, light: canvas /* screen */, dx: Float32Array, dy: Float32Array }} FoldField */
displaceCanvas(source, field, amount) → canvas     // remaps pixels along fold gradients (prints follow the cloth)
getFabricTexture(textureId, { width, height, scale, seed }) → canvas   // tileable, mid-grey, for overlay/soft-light
getAmbientOcclusion(view, { width, height, scale }) → canvas           // soft inner shadows at seams / region edges
```

### 8.7 garment compositor `engine/garment` [engine-render]
```js
prepareGarmentAssets(project, garment, viewId, { scale, resolvers, includeMotifs = true }) → Promise<GarmentAssets>
renderGarment(ctx, { project, garment, viewId, scale, assets, layers, transparent = false }) → void
  // ctx canvas = ARTBOARD × scale. layers (all default true):
  // { stage, shadow, base, prints, borders, motifs, shading, texture, details }
  // order: stage background → cast shadow → per region (array order): base colour × opacity → prints
  //        (displaced by fold field) → borders clipped to their regions → placed motifs (clip per instance)
  //        → shading (multiply) → light/sheen (screen) → fabric texture (soft-light, clipped to silhouette)
  //        → seams & details → outline
renderEditorLayers(project, garment, viewId, { scale, assets }) → { base: canvas, overlay: canvas, details: canvas }
  // live editor stack (§14): base = stage..borders (no motifs); overlay = shading+light+texture composited
  // as one canvas meant to be drawn with globalCompositeOperation 'multiply'-safe premultiplied approach;
  // details = seams/details/outline. Konva draws base → motif nodes → overlay → details.
hitTestRegion(garment, viewId, x, y) → regionId | null        // topmost region under the point
hitTestBorder(garment, viewId, project, x, y) → slotId | null // inside a visible border band
getSilhouetteBounds(garment, viewId) → { x, y, width, height }
```
Overlay compositing contract: `overlay` is split into `{ shade, light, texture }` canvases if a single canvas
cannot reproduce the export exactly; Konva then draws three `Image` nodes with `globalCompositeOperation`
`multiply`, `screen`, `soft-light` in that order. The export path uses the very same canvases at export scale.

### 8.8 export `engine/export` [engine-render]
```js
exportImage(request, { resolvers, onProgress, signal }) → Promise<{ blob, width, height, fileName }>
/** request: { target: 'canvas'|'garment'|'pattern-tile'|'border'|'motif', project, garment, viewId: 'front'|'back'|'both',
 *            scale: 1…4, transparent, regionId?, layerIndex?, slotId?, instanceId?, tilePixels?, borderLength? } */
exportPresentation({ collection, looks: Array<{ project, garment, meta }>, scale, onProgress, signal }) → Promise<Array<{ blob, fileName }>>
  // 1920×1080 × scale editorial sheets modelled on the PDF pages: look number + title (Playfair), description,
  // FABRIC / DETAILS blocks, season tag in gold, front + back renders, palette chips, print swatch; plus a cover sheet.
canvasToBlob(canvas, type = 'image/png', quality) → Promise<Blob>
downloadBlob(blob, fileName) → void
trimToContent(canvas, padding) → canvas            // garment-only export
encodePdf(pages: Array<{ canvas, widthMm, heightMm, bleedMm = 0, cropMarks = false, jpegQuality = 0.92 }>, { title, author }) → Promise<Blob>
  // minimal PDF 1.4 writer (no dependency): one page per entry, the canvas embedded as a DCTDecode JPEG at the
  // page size + bleed, optional crop marks; used for print-ready keepsakes (§8.9).
```
`onProgress({ step, total, label })`; honour `signal.aborted` between steps. Refuse (AppError
`export/too-large`) above `CAPS.maxExportPixels`. Fonts used on canvas are awaited with `document.fonts.load`.

### 8.9 keepsakes `engine/keepsake` + `assets/keepsakes` [keepsakes, wave 2]
Keepsake formats (`assets/keepsakes/formats.js`): `{ id, name, kind: 'print'|'digital', widthMm, heightMm, bleedMm,
digital: { width, height } /* free, screen resolution, branded */, print?: { width, height } /* 300 dpi + bleed */ }`.
Formats: bookmark 2×6 in · postcard 6×4 in · mini frame print 5×7 in · magnet 3×3 in · A5 art print · A4 art print
(print) and phone wallpaper 1290×2796 · social card 1080×1350 · story 1080×1920 (digital). Templates
(`assets/keepsakes/templates`) compose a project into a format: garment render (view, crop), a print swatch (one
region print tile), a border band (a border style laid straight or framing the card), motif accents, the look title,
a personal line ("Designed by …") and the Nilaya Creative / Heritage Hues lockup.
`renderKeepsake(ctx, { format, template, project, garment, assets, text, tier: 'digital'|'print' })`;
`exportKeepsake(request, { resolvers, onProgress, signal }) → { blob (always PNG), fileName, width, height, pdf?,
pdfFileName? }`. The digital tier carries a small brand mark; the print tier is 300 dpi with bleed and is delivered
as PNG + PDF (the `pdf` field).

## 9. Model — `src/model` [state]
- `factories.js`: `createProject({ garmentId, name, collectionId })` (applies garment defaults),
  `createRegionStyle(partial)`, `createPrintLayer(partial)`, `createBorderStyle(partial)`, `createBorderLayer(partial)`,
  `createMotifInstance(partial)`, `createCollection(partial)`, `defaultLookMeta()`.
- `operations.js`: pure, immutable document operations used by the store (each returns a new project or the same
  reference for a no-op): region/print/border/motif/fabric/realism/stage/look/palette updates, motif reorder,
  group/ungroup, duplicate (offset +24,+24), flip, lock, visibility, apply print preset, apply border preset,
  copy/paste region style, reset region/border to garment default.
- `validate.js`: `validateProject(input) → { ok, project, issues }` (repairs: clamps numbers to LIMITS, drops
  unknown regions/slots, unknown sources, bad colours, unsafe asset ids; caps arrays), `validateCollection`,
  `validateAsset`, `isHexColor`. Throws nothing; callers decide.
- `selectors.js`: `getRegionStyle(project, regionId)`, `getViewMotifs(project, view)`, `findMotif(project, id)`,
  `listUsedSources(project) → Source[]`.

## 10. Services — `src/services` [state]

### 10.1 storage
IndexedDB via `idb-keyval` `createStore` (one DB per store): `hues-projects`, `hues-collections`, `hues-assets`,
`hues-saved-motifs`, `hues-thumbnails`. In-memory fallback when IndexedDB is unavailable (private mode),
reported by `isPersistent()`. Repositories (`async`): `projectRepo.{ list() → ProjectMeta[], get(id), save(project),
remove(id), duplicate(id, overrides) }`, `collectionRepo.{ list, get, save, remove }`, `assetRepo.{ list, get, save,
remove }`, `savedMotifRepo.{ list, save, remove }`, `thumbnailRepo.{ get(projectId), save(projectId, dataUrl) }`.
`ProjectMeta = { id, name, garmentId, collectionId, updatedAt, look: { season } }`. Every read is validated.

### 10.2 uploads (security-critical)
`processUpload(file) → Promise<Asset>`:
- Accept only `UPLOAD_TYPES` by MIME **and** magic bytes; reject > `CAPS.uploadBytes`.
- Raster: read dimensions from the header **before decoding** (PNG IHDR, JPEG SOF, WebP VP8/VP8L/VP8X); reject
  > `CAPS.uploadPixels` or > `CAPS.uploadMaxSide`. Decode with `createImageBitmap` (`imageOrientation:
  'from-image'`), downscale to ≤ `CAPS.storedRasterMaxSide`, re-encode to PNG (alpha) or WebP → drops EXIF/GPS.
- SVG: parse with `DOMParser('image/svg+xml')`; reject parser errors; remove `script`, `foreignObject`, `iframe`,
  `object`, `embed`, `animate*`, `set`, every `on*` attribute, `href`/`xlink:href` not starting with `#`, `style`
  content containing `url(`/`@import`/`expression`; require a viewBox or width/height; re-serialise; extract colours.
- Display names: `sanitizeText(name, 60)`. Errors are `AppError('upload/…', userMessage)`.
`isSafeImageDataUrl(src)` = `/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/` — the only image-src
guard; used again at render time for raster assets.

### 10.3 autosave & thumbnails
`startAutosave(store)` subscribes to the project store; saves 800 ms after the last change, flushes on
`pagehide`/`visibilitychange`, retries once, reports `{ status: 'idle'|'saving'|'saved'|'error', savedAt }` back to
the store. Thumbnails (`services/thumbnails`) render the front view at scale 0.25 via the engine after saves
(debounced 4 s) and store a WebP data URL.

## 11. Stores — `src/stores` (zustand v5) [state]

`useProjectStore` — the open project + history:
```js
state:   { project, status: 'idle'|'loading'|'ready'|'error', error, past: Project[], future: Project[],
           save: { status, savedAt }, lastMergeKey, lastMergeAt }
actions: load(id), create({ garmentId, name, collectionId }) → id, replace(project), close(),
         apply(operation, ...args, { mergeKey }?)   // runs a model operation, records history
         undo(), redo(), canUndo(), canRedo(), beginGesture(), endGesture()
         // convenience wrappers for every model operation are exported as `projectActions.*`
```
History: snapshot stack of immutable projects (structural sharing), depth `CAPS.historyDepth`. Consecutive calls
with the same `mergeKey` within 800 ms, or inside a begin/endGesture pair, collapse into one entry (slider drags,
motif drags, typing). Undo/redo never touch `editorStore`.

`useEditorStore` — UI only (never persisted with the project):
```js
{ view: 'front'|'back', selection: { type: 'none' } | { type: 'region', id } | { type: 'border', id }
  | { type: 'motifs', ids } | { type: 'garment' }, hover: same shape | null,
  zoom, pan: { x, y }, fitZoom, tool: 'select'|'hand', mode: 'edit'|'preview'|'present',
  compare: { active, position 0…1 }, loupe: { active }, grid: { visible, snap, size }, guides: { snap },
  panels: { library: boolean, inspector: boolean }, libraryTab, librarySearch, inspectorTab, clipboard }
```
`useLibraryStore` — uploads + saved motifs (`load()`, `upload(files) → Asset[]`, `removeAsset(id)`,
`renameAsset(id, name)`, `saveMotif(entry)`, `removeSavedMotif(id)`; `assets`, `savedMotifs`, `status`).
`useCollectionStore` — `collections`, `projects` (ProjectMeta list), `load()`, `createCollection`, `updateCollection`,
`removeCollection` (looks move to "Unfiled"), `createLook(collectionId, { garmentId, name })`, `duplicateLook(id)`,
`renameLook(id, name)`, `moveLook(id, collectionId)`, `reorderLooks(collectionId, ids)`, `removeLook(id)`,
`remixSampleLook(sampleLook) → projectId`.
`useSettingsStore` — `theme: 'light'|'dark'|'system'` (localStorage `STORAGE_KEYS.theme`), `setTheme`.

## 12. UI kit — `src/components/common` [ui-kit]

Barrel `index.js`. Every control: hover, focus-visible, active, disabled, loading where relevant; full keyboard
support; labelled; 32 px min hit area on desktop, 44 px on coarse pointers (`pointer-coarse:`); tokens only.
- **Buttons:** `Button({ variant: 'primary'|'secondary'|'ghost'|'gold'|'danger', size: 'sm'|'md'|'lg', icon, iconRight,
  loading, to, href })`, `IconButton({ icon, label, shortcut, active, tooltipSide })` (tooltip from label + shortcut).
- **Overlays:** `Tooltip`, `Popover`, `Menu` (+ `MenuItem`, `MenuSeparator`, `MenuLabel`, submenu), `ContextMenu`
  (opens at pointer / Shift+F10 / Menu key, same items API as Menu), `Dialog`, `ConfirmDialog` + `useConfirm()`
  (promise-based), `Sheet` (side / bottom), `Toast` + `useToast()` (`success|error|info`, action button).
- **Form controls:** `Slider({ label, value, min, max, step, onChange, onChangeStart, onChangeEnd, format, unit })`
  (with inline numeric field, arrow-key and shift-step), `NumberField` (scrubbable label), `ColorField({ label, value,
  onChange, swatches })` → popover `ColorPicker` (saturation/value area, hue, hex input, swatches, EyeDropper API
  when available, recent colours), `Select` (custom listbox, typeahead), `SegmentedControl`, `Switch`, `Checkbox`,
  `TextField`, `TextArea`, `SearchField`, `Field` (label/description/error wrapper), `AngleDial` (rotation).
- **Display:** `Tabs`, `Badge`, `Kbd`, `Skeleton`, `EmptyState({ icon, title, description, action })`, `Spinner`,
  `ProgressBar`, `Divider`, `VisuallyHidden`, `Thumb` (square preview tile with selected / hover / focus states).
- **Motion:** `Reveal`, `Stagger`, `useReducedMotionSafe` (Framer Motion, transform/opacity only, 150–300 ms).
- **Providers:** `ThemeProvider` (applies `data-theme` on `<html>`, follows system when `'system'`), `ToastProvider`,
  `TooltipProvider` (shared delay). `src/app/providers.jsx` composes them (owned by ui-kit).

### 12.3 Hooks — `src/hooks` [ui-kit]
`useHotkeys(bindings, { enabled, allowInInputs })` (combos like `'mod+shift+z'`, ignores typing targets),
`useElementSize`, `useEventListener`, `useDebouncedCallback(fn, ms, { flushOnUnmount })`, `useLatest`,
`useMediaQuery`, `usePrefersReducedMotion`, `usePointerCoarse`, `useLocalStorageState(key, initial, { validate })`,
`useFocusTrap`, `useScrollLock`, `useDismissableLayer` (Escape + outside press; only the top-most layer reacts),
`useControllableState`, `useFileDrop({ accept, onFiles })`, `useRafCallback`.

## 13. Routes — `src/app/router.jsx` [orchestrator]

| path | page | notes |
|---|---|---|
| `/` | `features/projects/HomePage` | editorial launcher: hero, start a design (garment picker), recent projects, sample collection |
| `/projects` | `features/projects/ProjectsPage` | all saved projects: search, sort, garment filter, open, duplicate, delete (confirm) |
| `/studio/new` | `features/editor/NewProjectRoute` | `?garment=&collection=&name=&remix=<look number>` → creates, then `replace` to `/studio/:id` |
| `/studio/:projectId` | `features/editor/EditorPage` | full-screen studio |
| `/collections` | `features/collections/CollectionsPage` | your collections + the sample collection |
| `/collections/:collectionId` | `features/collections/CollectionPage` | grid / editorial view, season filter, look CRUD; sample by slug |
| `*` | `features/projects/NotFoundPage` | |

## 14. Design canvas — `src/components/canvas` (Konva) [canvas]
Drawing order (bottom → top; as built, artboard through details share one Konva layer, see §19.9): **artboard**
(stage background, garment `base` image from `renderEditorLayers`) →
**motifs** (one Konva node per MotifInstance: `Image` of `loadSourceImage` at on-screen px, clip group per
`clip`) → **overlay** (shade/light/texture images, listening=false) → **details** image → **interaction**
(hover outline of region/border under the pointer, selection outline, `Transformer` for selected motifs, snap guides,
grid, marquee). Region/border selection by click uses `hitTestRegion`/`hitTestBorder` in garment units.
Required: drag-and-drop from the library (HTML5 DnD payload `application/x-hues-source` = JSON Source, dropped at
pointer), drag/resize/rotate with Transformer (shift = keep ratio / 15° snaps), multi-select (shift/ctrl-click +
marquee), alignment guides (garment centre line, region bounds, other motifs; 6 px screen threshold), snap to grid,
zoom (ctrl/⌘+wheel, pinch, buttons, fit, 25–800 %), pan (space-drag, hand tool, middle mouse, two-finger),
fullscreen preview, compare (original vs customised split slider; original = garment defaults), detail loupe
(2.5× high-res lens), keyboard nudging (arrows 1, shift 10 units). Base layer re-renders only when regions,
borders, fabric, realism, stage or view change (not on motif edits); rendering runs at reduced scale during drags
and refines on idle.

## 15. Library panel — `src/components/library` [editor]
Tabs: Garments · Ajrakh · Kalamkari · Floral · Paisley · Geometric · Borders · Prints (archive + presets) ·
Textures · Uploads (+ saved motifs). Search across names/tags, category chips, recently used. Tiles are drag
sources and keyboard-activatable: Enter adds a motif to the canvas centre (or applies to the selected region when
one is selected), context menu offers "Add to garment", "Fill selected region", "Use in selected border".
Uploads: drop zone + file button (PNG/JPG/SVG), progress, errors as toasts, rename, delete (confirm).

## 16. Inspector — `src/components/inspector` [inspector]
Context-aware by `selection.type`: **region** (visibility, base colour + palette swatches, opacity, print layers:
add/remove/reorder/duplicate/visibility, source picker, recolour slots, repeat style, size, spacing X/Y, rotation,
angle, offset, opacity, blend, scatter/radial/single controls, apply print preset, copy/paste style, reset),
**border** (visibility, width, background, opacity, inner/outer lines, layers with mode/source/colours/size/
spacing/rotation/offset/arrangement/opacity, presets, reset), **motifs** (position, size, rotation, opacity, blend,
flip, recolour, lock, visibility, arrange, align (to garment / selection), distribute, group/ungroup, clip, save to
library), **garment/none** (garment switch, fabric texture + intensity, realism, stage background, palette, look
details: description, fabric, details, season, notes). A **Layers** tab lists regions, borders and motifs for the
current view with visibility/lock toggles, rename and drag reordering of motifs.

## 17. Keyboard shortcuts (registered in `features/editor`)
⌘/Ctrl Z undo · ⇧⌘Z / Ctrl Y redo · ⌘D duplicate · Delete/Backspace delete · ⌘G group · ⇧⌘G ungroup ·
⌘] / ⌘[ forward / backward · ⇧⌘] / ⇧⌘[ to front / back · ⌘L lock · ⌘C / ⌘V copy / paste · ⌘A select all motifs ·
Esc clear selection / exit mode · V select · H / Space hand · F flip view front/back · ⌘0 fit · ⌘= / ⌘- zoom ·
P preview · \ compare · L loupe · G grid · ⌘E export · ⌘S save now · ? shortcuts dialog.

## 18. Conventions
- JS + JSX, ES modules, named exports (route pages default-export). Prettier config in repo.
- Components `PascalCase.jsx`, other files `camelCase.js`, barrel `index.js` per folder.
- Tailwind tokens only (`bg-surface`, `text-ink`, `border-line`, `bg-primary`, `text-accent-text`…); raw hex only in
  artwork/asset data and canvas drawing.
- Errors: services throw `AppError(code, userMessage)`; UI shows `getErrorMessage(e)` in a toast; `reportError` logs.
- Accessibility: semantic landmarks, labelled controls, visible focus, 4.5:1 text contrast, keyboard paths for every
  action (canvas actions also reachable from the inspector/layers list), `aria-live` status for saves/exports.
- Motion: 150–300 ms, transform/opacity only, `prefers-reduced-motion` honoured (MotionConfig `reducedMotion="user"`).
- Performance: lazy routes; engine caches; no React re-render per pointer move (Konva nodes updated imperatively
  during drags, committed on drag end); `memo` heavy subtrees; images `loading="lazy"` with width/height.
- Tests: Vitest + jsdom next to the code (`*.test.js`). **Run vitest from `D:/krishi/jersey` with an uppercase drive
  (PowerShell `Set-Location "D:\krishi\jersey"`)** — lowercase `d:` breaks module resolution.
- Visual QA: dev server `http://localhost:5173` (already running; never start another — Vite allows one per
  project). Lab: `/lab.html?view=<name>&theme=dark`. Screenshots: `node scripts/shot.mjs <url> <out.png> --w= --h=
  --full --wait= --reduced-motion --mobile --click=<css> --type=<css>::<text>`; long pages: `node
  scripts/qa/slice.mjs <png> <outDir> --h=1500`. Put screenshots in your scratchpad folder, never in the repo.

## 19. As built

Pointers to what the code adds to §1–18, checked against `src/` on 19 Dec 2026. The visitor flow and keepsake
frames are specified in `docs/EXPERIENCE.md`, which wins where it differs.

**Corrected in §1–18:**
- §7.4: palettes have a `description`; the two Nilaya stories keep 9 and 5 colours.
- §8.4: the repeat cell is the motif box plus the gap.
- §8.9: `exportKeepsake` takes `{ resolvers, onProgress, signal }` and returns the PNG `blob`, plus `pdf` on the
  print tier.
- §14: base, motifs, overlays and details share one Konva layer.

**Shell (`src/app`)**
- Providers, outer → inner: `AppProviders` → `MotionConfig reducedMotion="user"` → `ThemeProvider` →
  `TooltipProvider` → `ToastProvider` → `ConfirmProvider` → router.
- `router.jsx`: lazy pages under `RootLayout`, with `errorElement: <RouteError />`.
  - `prefetchRoutes()` runs 1.2 s after first load, when idle.
  - No `basename` yet, so sub-path hosting needs one (`docs/DEPLOY.md`).
  - Planned in EXPERIENCE.md but not in the router when this was written: `/create`.
- `RouteError.jsx`: plain markup, three cases: 404, "A new version is ready" (chunk load failed), generic.
- `transitions/RoomTransition.jsx` + `doorway.js`: the doorframe between pages.
  - Keyed on pathname; `REPLACE` navigations switch instantly.
  - 720 ms ease-in-out (DESIGN_SYSTEM says ~550 ms; to confirm). Reduced motion: 150 ms fade.
- `transitions/WelcomeDoor.jsx`: the logo door opens once per session (sessionStorage `hues:welcomed`).
  - About 1.45 s; any key, a click or Skip ends it. `?welcome=1` forces it.
  - It never plays under `navigator.webdriver`.

**URL parameters**
- `/studio/new?garment=<id|frame-id>&name=&collection=&remix=01–10&extra=<archive-09-saree|archive-10-dupatta>`.
  Precedence: remix → extra → garment. Parser: `features/editor/newProjectParams.js`.
- Link builders: `buildNewDesignUrl`, `buildRemixUrl`, `buildExtraUrl`, `buildProjectUrl` (`@/features/projects`).
- `/projects?q=&garment=&sort=recent|name`.
- `/collections/:id?view=grid|editorial&season=&sort=order|recent|name`, plus `#look-NN`.
- Experience helpers (`features/experience/lib/experienceUrls.js`): `buildFrameChooserUrl({ printId })` →
  `/?step=frames&print=<id>`, and `buildFrameStudioUrl(frameId, { printId })` →
  `/studio/new?garment=frame-<id>&print=<id>`.
  - These were written against EXPERIENCE.md §1. §0 (13:25) moves the chooser to
    `/create?step=choose&look=0X|print=<id>`; reconcile the two when `/create` lands.

**Stores**
- `useEditorStore`: `INSPECTOR_TABS` `'design'|'layers'`; `LIBRARY_TABS`, `TOOLS`, `MODES`, `CLIPBOARD_KINDS`;
  `ZOOM_LIMITS` 0.25–8; `GRID_LIMITS` 10–300, default 50. A pan of (0, 0) means "fit".
- `useProjectStore`: `load` / `create` return Promises; `apply` returns a boolean; adds `saveNow`, `reportSave`,
  `markPersisted`, `persisted`. Undo snapshots pass through `removeMissingAssets`.
- `projectActions.*`: return booleans, except that adds and duplicates return the new id(s) and `copy*` return
  data.
- `onProjectSaved(listener)`: the collection store upserts metas from it; `updateLookMeta`.
  `useLibraryStore.removeAsset` cleans every design.

**Model, services, assets**
- `PrintLayer.name` (≤ `LAYER_NAME_LENGTH` 40). `createDefaultDesign`, `createProjectFromDesign`,
  `createProjectFromSampleLook`, `removeAssetUsage`, `removeMissingAssets`.
- `validateProject(input, { hasAsset })`; `projectRepo.duplicate` copies thumbnails; newer-schema records are
  hidden from lists.
- Garments: `getBorderMeta`, `getViewBorders`, `PREVIEW_TONES`. Several bands can share one slot id. Left/right
  follow the wearer. Extra regions: `lining`, `belt`, `cape-lining`, `ankle-bands`.
- **Frames**: `FRAMES`, `FRAME_IDS`, `isFrame`, `getFrame`, `frameBounds` (`@/assets/garments`).
  - Frames have `kind: 'frame'`, `keepsakeFormatId` and `bounds`.
  - Regions `field` (+ `panel`); slots `edge-border` (+ `panel-border`).
  - `getGarment` resolves frames; `GARMENTS` lists garments only.
- Motifs: `searchMotifs`, `MotifDef.continuous`. Borders: `borderPresetsByFamily`; spacing 0 needs
  `mode: 'strip'`. Prints: `family` values, `borderPresetId`, `getArchivePreset`. Palettes: `getPalette`,
  `swatchName`.
- Lookbook: `series`, `closingParts`, `remix.printPresetId`, `normalizeLookNumber`, `STUDIO_EXTRAS`.
- Content counts: 65 motifs, 25 border presets, 36 print presets, 10 textures, 20 palettes, 40 swatches.

**Engine**
- `renderEditorLayers(...) → { base, overlay: { shade, light, texture }, details, composites, … }`. Overlay entries
  and `details` are **null** when off; skip them.
- `getAmbientOcclusion` returns a half-resolution canvas. `MAX_CACHED_SCALE` is 2.5.
- `exportImage` also accepts `{ source, colors, pixelSize }` and `viewId: 'both'`.
- `exportPresentation` needs `resolvers`.
- `exportFrame` / `planFrameExport` / `validateFrameRequest` (`engine/export/frame.js`) crop a frame to its
  `bounds` at the format's exact pixels.
- `src/engine/cooperative.js`: exports yield to the browser every ~40 ms (`YIELD_BUDGET_MS`).
- Optional parameters added: `computeTile({ aspect })`, `placeInBounds({ aspect, area, period })`,
  `paintBorder({ periodic })`, `hitTestRegion(…, { project })`, `createResolvers({ getMotif })`.
- Error codes: `export/*`, `pdf/*`, `render/*`, `engine/source-missing|image-decode|unsafe-image`, `keepsake/*`.

**Keepsakes**
- Format ids: `bookmark`, `postcard`, `mini-print`, `magnet`, `a5-print`, `a4-print` (paper), and `wallpaper`,
  `social-card`, `story` (screen). `KEEPSAKE_FORMAT_GROUPS` groups them `paper` / `screen`.
- Print sizes are 300 dpi with 3 mm bleed.
- Template ids: `heirloom`, `plate`, `archive`, `pair`; every format offers all four.
- Grounds: `paper`, `stone`, `charcoal`; slots marked `'choice'` follow `options.background`.
  `getTemplateNeeds` and `getKeepsakeGroundChoices` decide which pickers show.
- The signature line is `BRAND.keepsakeSignature`.

**Components**
- UI kit: `Z_LAYERS` (base 0 · raised 10 · sticky 20 · floating 30 · overlay 50 · toast 70 · tooltip 80; the
  welcome door is `z-[100]`), `UIProviders`, `ConfirmProvider`, data-driven `Tabs`.
- Canvas: `DesignCanvas({ className, insets, children })`, `useCanvasApi()`, `SOURCE_MIME`
  `'application/x-hues-source'`.
- Previews: `ProjectPreview` (blob URL), `GarmentPreview` (SVG data URL).
- `<Inspector />` needs its parent to set a height.
- `ExportStudio({ open, onClose, initialTab })`: multi-file downloads come as one ZIP.
- Site: `BrandMark({ variant: 'color'|'mono' })`, `SitePage`, `useNewProject`.

**Storage**
- IndexedDB databases: `hues-projects`, `hues-collections`, `hues-assets`, `hues-saved-motifs`,
  `hues-thumbnails`.
- localStorage `hues:*` keys (`STORAGE_KEYS`), and sessionStorage `hues:welcomed`.
- No network requests.
