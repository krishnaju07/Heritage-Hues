# Heritage Hues Atelier — Design direction

**Audience.** Visitors to Nilaya Creative (curious, design-literate, not trained designers), plus textile and
fashion designers who want real control. Beginners must succeed on the first try; professionals must not feel
limited.

**Tone.** A quiet atelier, not a dashboard. Warm ivory paper, near-black ink and earth tones (umber, deep earth,
cinnamon, sandstone) from the Nilaya Creative palette; the logo terracotta stays the single highlight. Generous margins, editorial serif headlines, calm interface type, crafted details
(hairline rules, small-caps eyebrows, numbered looks "LOOK 01 — THE PINK CAPE").

**One memorable idea: the garment is the page.** The artboard sits on the workspace like a lookbook plate; the
chrome floats around it in thin, paper-like panels so the textile is always the loudest thing on screen. Every
change reads instantly on the cloth: prints follow folds, shading sits on top, borders follow the hem.

## Colour roles (src/styles/index.css) — Nilaya Creative palette
| Role | Light | Dark | Use |
|---|---|---|---|
| app | #f7f3ec warm ivory | #0a0a0a midnight black | page background |
| surface | #fcfaf6 | #1c1c1e charcoal gray | panels, cards |
| raised | #ffffff | #262628 | popovers, dialogs |
| sunken | #efe8dd | #050505 | inputs, wells |
| workspace | #ece5da | #111111 | canvas surround (dot grid) |
| ink / ink-muted / ink-subtle | #1c1c1e / #55504a / #6b645d | #edeae3 / #b0b0b0 / #8f8c88 | text, all ≥ 4.5:1 |
| headline | #6e3b2c umber | #e8c1a0 clay | display and section headlines |
| line / line-strong | #e7ded1 / #d4c6b4 | #2c2c2e / #3a3a3c stone gray | hairlines, borders |
| primary (+fg, -text, -soft) | #4a2c24 deep earth (text #6e3b2c) | #8c4a2f cinnamon (text #e8c1a0) | primary actions, selection |
| accent (+fg, -text, -soft) | #d9a679 sandstone (text #8c4a2f cinnamon) | #d9a679 | decorative details, active ticks, focus |
| brand | #b05c37 logo terracotta | #b05c37 | the logo and brand mark ONLY |
| success / warning / danger | #2f6b4f / #8a5a12 / #a12a2a | #6fbf94 / #e0a94a / #e07070 | status |

Rules from the client: ivory backgrounds, dark near-black text, earth tones for headlines and other accents, and
no headline or UI element uses the logo terracotta: the logo must stay the highlight. Sandstone is decorative only
(1.96:1 on ivory): never small text. Earth palette for reference: Warm Beige #F2D2B6, Clay #E8C1A0, Sandstone
#D9A679, Terracotta #C96A4A, Burnt Clay #A6543A, Cinnamon #8C4A2F, Rust #B7412E, Umber #6E3B2C, Deep Earth #4A2C24.

## Brand mark & transitions (client direction)
The Nilaya Creative logo (src/assets/brand/doorMark.js) is a charcoal door frame with a terracotta door swung open.
Two meanings, two motions:
- **The open door = "everyone is welcome".** Once per visit, on arrival (first load of the site): the frame draws
  in, then the terracotta door swings open on its hinge (perspective rotateY on the right post) and the home page
  appears through the doorway. About 1.45 s plus a 0.35 s fade, skippable (click, any key or Skip), never repeated in a session.
- **The frame = "you are in the right place, you just move room to room".** Every route change uses the frame
  only, never the door: the charcoal doorframe outline appears centred, the next page is revealed inside the
  opening, then the frame scales past the viewport edges so you pass through the doorway into the next room
  (720 ms, ease-in-out so the approach accelerates like a step forward; transform / opacity / clip-path only). Same-page state changes never trigger it.
- Reduced motion: both become a 150 ms crossfade. In-page loading states reuse the frame outline drawing itself
  in (stroke reveal), never the door.

## Type
- **Playfair Display** (variable, roman + italic) for display, titles, look names, numbers in editorial layouts.
  Italic for the second beat of a headline: "Where *Ajrakh* meets Kalamkari".
- **Inter** (variable) for all interface text. 14 px body, 12 px labels, 11 px uppercase eyebrows (+0.16em).
- Scale tokens: `text-micro` 11 · `text-label` 12 · `text-body` 14 · `text-lede` 17 · `text-heading` 22 ·
  `text-title` 28–40 fluid · `text-display` 44–92 fluid. Line length 60–75ch for prose.

## Space, radius, elevation, motion
- 4 px grid; panel padding 16/20; section rhythm 24/32/48.
- Radius: xs 4 · sm 6 (inputs, chips) · md 10 (panels, tiles) · lg 14 (dialogs) · xl 20 (hero media). No pills
  except tags and segmented controls.
- Elevation: `shadow-hairline` (tiles), `shadow-panel` (docked panels), `shadow-float` (floating toolbars),
  `shadow-pop` (menus, dialogs). Glass (backdrop-blur) only on the floating canvas toolbar.
- Motion: 150 ms (hover), 200 ms (panels, popovers), 280 ms (page / sheet). `ease-out-quint`. Transform and opacity
  only. Reduced motion: no slides, fades ≤ 120 ms.

## Components (the look)
- Controls are quiet: 32 px high desktop (44 px touch), sunken fill, hairline border, gold focus ring.
- Sliders: thin 2 px track in line-strong, burgundy fill, 14 px ivory thumb with ring; value shown in tabular nums.
- Library tiles: square thumbnails on surface with a hairline; hover lifts 2 px and shows the name; selected =
  2 px burgundy ring with gold corner tick.
- Inspector sections: small-caps eyebrow headers with hairline rules, collapsible, never boxed cards.
- Floating toolbar: pill-less rounded-lg bar, raised surface at 88 % with blur, shadow-float, icon buttons 36 px.
- Empty states: an Ajrakh line motif in accent at 40 % + serif title + one helpful action.

## Do / don't
- Do: asymmetric editorial layouts on Home and Collections (large plate image + narrow text column, like the PDF).
- Do: real content (the 10 looks, the Print Archive), real motifs, real names.
- Don't: gradients as decoration, glassmorphism on panels, emoji, grids of identical rounded cards, lorem ipsum,
  heavy shadows, more than two typefaces.
