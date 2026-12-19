# Visitor experience & keepsake frames (client direction, 19 Dec 2026, 13:03)

> "It looks good, need it to be minimal. Like a slide show of the swatches and garment, and then a question:
> want to make something related? Then the frame, which will be to customise, not the clothing. They can use the
> pattern-only motifs to customise." — client

This document is the contract for the visitor flow. It extends docs/ARCHITECTURE.md; where they differ, this wins.

## 0. Client copy and refinement (13:25). Read this first; it refines §1 below.

The client annotated the current Home:
- **Home `/` stays editorial** (site module). The hero keeps "Where *Ajrakh* Meets Kalamkari", the subtitle and the
  intro. **The large photograph becomes an auto slideshow of all 10 looks**: crossfade, about 4.5 s per look,
  caption "LOOK 0X — TITLE" and season, pause on hover and focus, dot or number controls, manual only under
  reduced motion. Hero buttons: **Start creating** (→ `/create`) and **Play with the possibilities** (scrolls to
  the looks).
- **"Ten looks · Hues Collection 1 / Remix a look" becomes "Play with the possibilities."** Remove the "ten looks"
  eyebrow. It is the same looks rail, and each look's action is **Make it yours** → `/create?look=0X`: the frame
  chooser with that look's print and colour story preselected, never garment editing.
- **Then a section:**
  - eyebrow **YOUR DESIGN JOURNEY STARTS HERE**
  - headline **What will you create?**
  - **A little more indigo? A different motif? Perhaps an unexpected mix of prints?**
  - **Step into the Atelier. Pick your favourite elements, play with patterns, explore colours and turn an
    existing look into something uniquely yours.**
  - link **Start creating →** to `/create`.
- **`/create`** (experience module): the question and the frame chooser. The Home hero already is the slideshow,
  so this route opens at the question, or at the chooser with `?step=choose`. `?look=0X` or `?print=<id>`
  preselect the look's print or palette, and the choice goes to
  `/studio/new?garment=frame-<id>&look=0X|&print=<id>`.
- **Inside the frame studio, the left rail holds the five creative building blocks**, in this order and with this
  exact copy (title, then the description shown under the title in the panel and in the first-visit coach marks):
  1. **Motifs**: Choose individual floral, geometric and heritage-inspired elements.
  2. **Colour stories**: Experiment with indigo, ochre, terracotta and other palettes.
  3. **Borders**: Add, remove or replace decorative borders.
  4. **Prints**: Mix and match different patterns.
  5. **Composition**: Arrange elements and see your interpretation come alive. (This is the layers and arrange
     panel: order, align, group, lock and hide.)
- **Finishing and downloading.** The downloaded keepsake carries the line **"The inspiration is ours. The
  expression is yours."** set small and elegant (Playfair italic) near the Nilaya Creative mark at the foot of the
  keepsake, inside the safe area. The Keep it / download dialog shows the same sentence above the Download
  button.

## 1. The flow (route `/`)

1. **Slideshow** (`features/experience`): full-screen and minimal. Slides alternate Print Archive swatches
   (`SAMPLE_COLLECTION.archive[*].image`, or the matching vector print rendered by the engine) and lookbook looks
   (`SAMPLE_COLLECTION.looks[*].images.hero` / portrait). Each slide has a one-line caption only ("Pattern 06 ·
   Multicolour Star Tile", "Look 04 — Crimson Lattice Maxi"). Auto-advances every ~4.5 s with a slow crossfade and a
   subtle scale drift. Pauses on hover, focus or touch. Arrow keys and swipe move it, and there are dot indicators.
   Reduced motion: no drift, instant cut, no autoplay. Chrome is the Nilaya Creative lockup top-left, a small
   "Lookbook" link top-right, and a quiet "Make something" button bottom-right.
2. **The question** after one full cycle, on "Make something", or on a key press: a calm full-screen card that
   asks *"Want to make something of your own?"* with a one-line explanation ("Choose a keepsake, then dress it in
   Ajrakh and Kalamkari patterns."). Buttons: **Yes, let's make one** → step 3; **Keep looking** → back to the
   slideshow.
3. **Choose a frame**: the seven keepsake frames (§2) as true-proportion outlines with name and size, for example
   "Bookmark · 2 × 6 in". Choosing one walks through the doorframe (room transition) into the frame studio at
   `/studio/new?garment=frame-<id>`.
4. **Frame studio** (§3): customise the frame with patterns, motifs, borders and colours only, then **Keep it**,
   which downloads the keepsake at its exact size.

The previous editorial Home moves to `/lookbook` as a quiet secondary page (the collection story), linked from the
slideshow. Projects (`/projects`) lists saved frames as "Your keepsakes".

## 2. Frames (`src/assets/garments/frames/`)

A frame is a `GarmentDef` (ARCHITECTURE §5) with three extra fields:
`kind: 'frame'`, `keepsakeFormatId` (an id from `src/assets/keepsakes/formats.js`), and
`bounds: { x, y, width, height }`. `bounds` is the frame rectangle in artboard units: the format's exact aspect,
centred on the 1200 × 1500 artboard and as large as fits with a 90-unit margin. Garments have
`kind: 'garment'` (default when absent). `getGarment(id)` resolves frames too; `FRAMES`, `FRAME_IDS` and
`isFrame(def)` are exported from `@/assets/garments`. `GARMENTS` stays garments only, so garment pickers do not
list frames.

| id | format | shape |
|---|---|---|
| `frame-bookmark` | `bookmark` (2 × 6 in) | tall strip with a tassel hole near the top |
| `frame-mini-print` | `mini-print` (5 × 7 in) | portrait print with an inner mount window |
| `frame-postcard` | `postcard` (6 × 4 in) | landscape card |
| `frame-magnet` | `magnet` (3 × 3 in) | square tile with softly rounded corners |
| `frame-a5-print` | `a5-print` | portrait art print with an inner window |
| `frame-wallpaper` | `wallpaper` (1290 × 2796) | phone screen with a clock safe zone at the top |
| `frame-social` | `social-card` (1080 × 1350) | 4:5 card |

- Regions: `field` (the whole frame, front and back) and `panel` (an inner window, front, on frames that have
  one).
- Border slots: `edge-border` (the perimeter, band inside the edge) and `panel-border` (around the panel, where it
  exists).
- No folds, no seams. `details` holds the bookmark tassel hole (a `button` detail drawn as a punched hole) and the
  wallpaper clock-zone hint.
- The back view repeats the field with a plain reverse. The studio shows the front only; the back exists so the
  schema stays uniform.
- Defaults: an ivory or earth ground with a Print Archive print on `field` and a matching border preset on
  `edge-border`; realism `{ folds: 0, shadows: 0.25, sheen: 0 }`; stage `ivory`.

## 3. Frame studio (the editor in frame mode)

When the open project's garment `isFrame`, the editor runs in **frame mode**. The same components are used,
reduced to what the client asked for.

- **Library:** only **Patterns** (print presets, the Print Archive first), **Motifs** (Ajrakh, Kalamkari, Floral,
  Paisley, Geometric as filter chips in one tab), **Borders** and **Colours** (palettes, including Nilaya earth).
  There is no Garments, Textures or Uploads tab.
- **Canvas:** the frame on the ivory stage, front only, so the view switch is hidden. Compare, loupe and grid stay
  in an overflow menu. Clicking the field or panel selects it; motifs can be placed, moved, resized and rotated.
- **Inspector:** field and panel colour and pattern (repeat, scale, spacing, rotation, colours), borders, motifs.
  Realism, fabric texture and garment switching are hidden, and look details are reduced to an optional title.
- **Top bar:** lockup, title, undo/redo, save status and a primary **Keep it** button.
- **Keep it** opens a small dialog: a preview at the true aspect, the size ("Bookmark · 600 × 1800 px"), and
  **Download PNG** through `exportFrame` (digital tier). With `FEATURES.printReadyKeepsakes` a print-ready PDF
  option appears, but it is off for launch. The pro Export Studio stays reachable from the overflow menu.

## 4. Feature switches (`src/config/brand.js`)

`FEATURES.garmentStudio = false` hides every garment-customisation entry point from visitors: the garment
picker, "Remix this look", "Open the Atelier" with garments, and the Garments library tab. The code and routes
remain, so the studio still opens with `?garment=<garment id>` for internal use. The lookbook pages still show
the looks as inspiration. Their call to action is **Make it yours** → `/create?look=0X` (the frame chooser with
that look's print and colour story preselected).

## 5. Engine

`exportFrame({ project, garment, viewId, formatId, tier }, { resolvers, onProgress, signal })` in
`@/engine/export` renders the frame through `renderGarment`, crops to `bounds` and outputs the format's exact
pixels (digital), or 300 dpi with bleed plus a PDF (print).

## 6. As built (19 Dec 2026)

- `/create` (`src/features/experience`): opens at the question; `?step=choose` frame chooser; `?step=show`
  swatch-and-look slideshow ("Keep looking"); `?look=01`–`10` / `?print=<id>` open the chooser preselected.
  Builders: `buildCreateUrl({ lookNumber, printId })` (`@/features/experience`, also in `@/features/projects`).
- `/studio/new?garment=frame-<id>[&look=0X][&print=<id>]` opens the frame studio dressed in that look or print
  (stored as the starting state, no undo step). With `FEATURES.garmentStudio` off, `?remix=0X` redirects to
  `/create?look=0X` and `?extra=<id>` to `/create?print=<its print>`; `?garment=<garment id>` still works.
- Transitions (client, 14:13): only navigating into `/create` plays the doorframe walk; every other change is
  instant. The arrival "welcome door" is off (preview it with `?welcome=1`).
- Home: hero slideshow of the 10 looks → "Play with the possibilities. / What will you create?" → Start
  creating. The looks rail was removed (it repeated the slideshow). Light theme is the default.
- Frame studio: left rail = Motifs, Colour stories, Borders, Prints, Composition (client copy), coach marks
  under `hues:frame-onboarding-seen`; Keep it → `exportFrame` digital tier with `BRAND.keepsakeSignature` and
  the Nilaya door mark; exact sizes (bookmark 600 × 1800, postcard 1800 × 1200, wallpaper 1290 × 2796 …).
  `FloatingToolbar showViewSwitch={false}` on frames. Guide details (`guide: true`) are never painted.
