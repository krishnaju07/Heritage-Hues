# Build report — Heritage Hues by Nilaya Creative

**19 Dec 2026.**

## Summary

Heritage Hues is a browser-only keepsake studio for Nilaya Creative. Visitors see Rupa V's lookbook *Hues
Collection 1 — Where Ajrakh Meets Kalamkari*, then ask themselves "What will you create?". They choose a keepsake
frame (bookmark, mini print, postcard, magnet, A5 print, phone wallpaper, social card) and dress it with the five
creative building blocks: Motifs, Colour stories, Borders, Prints, Composition. Then they download it free at its
exact size, signed "The inspiration is ours. The expression is yours."

- There is no backend, no account, no email gate and no payment (client decisions). Data stays in the browser.
- The full garment studio (10 garments) is built and kept behind `FEATURES.garmentStudio = false`. The 300 dpi
  print-ready PDF tier is built behind `FEATURES.printReadyKeepsakes = false`.

## What was built

| Area | What exists |
|---|---|
| Visitor flow (`docs/EXPERIENCE.md`, DECISIONS 20–22) | Home `/`: editorial hero with an auto slideshow of the 10 looks → "Play with the possibilities. / What will you create?" → Start creating. `/create`: "Want to make something of your own?" → frame chooser (`?look=` / `?print=` preselect). Frame studio → **Keep it** dialog with live preview, size line and the signature sentence → exact-size PNG. |
| Brand | Nilaya Creative palette (ivory, near-black text, earth-tone headlines, terracotta reserved for the logo), door mark traced from the official logo, "rough becomes remarkable". Light theme by default; dark theme on the Midnight Line neutrals. |
| Motion | The doorframe walk plays only when someone goes to `/create` (client: "only when someone says create"). Other page changes are instant. Reduced motion is honoured everywhere. |
| Frames | 7 frames in `src/assets/garments/frames/`, each dressed by default in a Print Archive print and a border preset; `exportFrame` outputs the exact digital size (bookmark 600 × 1800, postcard 1800 × 1200, wallpaper 1290 × 2796 …). |
| Atelier (editor) | Konva canvas (select, drag, resize, rotate, guides, zoom, pan, pinch, compare, loupe), library, inspector, Layers / Composition, shortcuts, autosave, 120-step undo; desktop, tablet and phone layouts; frame mode with the five building blocks and coach marks. |
| Export | Keep it (frames); keepsakes in 9 formats × 4 templates; designer files (canvas up to 4×, pattern tile, border strip, motif, presentation). Exports are cooperative (the page stays responsive; Cancel within ~0.4 s) and pixel-identical to the preview. |
| Engine | One pure canvas renderer for canvas, thumbnails, keepsakes and exports: 8 repeat types, warps, borders on curves, folds, shading and sheen, weaves, PDF writer, signature line. |
| Content | 65 motifs, 25 border presets, 36 print presets (Print Archive 01–10 recreated), 10 textures, 20 palettes (incl. Nilaya earth, Midnight line), 10 garments, 7 frames, 10 lookbook looks with 40 photos and remix designs. |
| Security | One strict image-src guard; uploads checked by MIME and magic bytes, header-based size limits before decoding, re-encoded (EXIF dropped); SVG sanitiser; control characters stripped from all user text; recommended CSP and headers in `DEPLOY.md`. |

Decisions and reasons: [`DECISIONS.md`](DECISIONS.md). Visitor-flow contract: [`EXPERIENCE.md`](EXPERIENCE.md).
Hosting: [`DEPLOY.md`](DEPLOY.md). Content recipes: [`ADDING_CONTENT.md`](ADDING_CONTENT.md).

## Verification (final gate, 19 Dec 2026 ~14:40)

| Check | Command | Result |
|---|---|---|
| Unit and integration tests | `npx vitest run` (from `D:\krishi\jersey`) | **169 files, 2,322 tests passed, 0 failed** |
| Lint | `npx eslint .` | **0 problems** |
| Build | `npx vite build` | **passed** (13 s); entry 128 kB gzip, vendors split (react 68, motion 59, router 30, konva 101 kB gzip), editor chunk 109 kB gzip loads on demand |
| End-to-end + axe | `npx playwright test --workers=2` | see "End-to-end" below |
| Screenshot sweep | `scripts/qa/sweep.mjs` (375 and 1280 px) | **18/18** route × viewport combinations: no console errors, no horizontal overflow; reviewed by eye |
| Frame downloads | `scripts/qa/frame-mode/check.mjs` | 6/6 runs: PNG IHDR sizes equal the format (bookmark 600 × 1800, postcard 1800 × 1200, wallpaper 1290 × 2796), signature visible |
| Export parity | `scripts/qa/engine-fixes/ab-render.mjs` | 0 px difference in 33 cases (10 garments, 0.5–4×) |

### End-to-end

- Full run (`npx playwright test --workers=2`, 12.4 min): **52 passed, 1 failed, 2 skipped**. The failure was a
  test bug (a toast's own "Undo" button matched alongside the top-bar Undo); the locator was scoped to the
  History group, no assertion weakened. The re-run of that spec with `--repeat-each=3 --retries=0` passed **6/6**.
  The 2 skips are phone-only tests in the desktop project (they pass in the mobile project). The full run was
  not repeated after the one-spec fix.
- Covered: Home → Start creating → question → chooser → bookmark studio → Prints, Motifs, Colour stories, undo
  and redo → Keep it (size line and signature shown) → **600 × 1800** PNG; reload restores the keepsake and
  `/projects` lists it under "Your keepsakes"; lookbook Look 04 "Make it yours" → `/create?look=04` → wallpaper →
  **1290 × 2796** PNG; old `?remix=01` links land on `/create?look=01`; collections and projects CRUD; designer
  files (tile 512, canvas 2× = 2400 × 3000); 404 and invalid links.
- Accessibility: axe (WCAG 2.1 AA, serious or critical = failure) in light and dark themes on `/`, `/create`, the
  chooser, `/projects`, `/collections`, the sample collection, the lookbook, the frame studio and the Keep it
  dialog: **no violations**. Light is the default theme on a first visit. Layout @mobile: no sideways scroll and
  no console errors on every route.

## Known limitations

- **Images:** lookbook photos are at most about 640 px wide (cropped from the PDF pages) and the Print Archive
  swatch photos 240 px, so large slides look soft on high-DPI screens. The client will supply crisp originals.
- **Performance:** a 4× export of the saree's pallu still has one ~21 s synchronous warp (exports of frames are
  far smaller and fast); first render of a new zoom level is pre-warmed on idle.
- **Fidelity:** garments and frames are illustrations, not cloth simulation; tile exports ignore grain and angle;
  the A5 digital size (1240 × 1748) differs from the true A5 aspect by 0.65%.
- **Interaction:** fully clipped motifs are reached through the Layers list; snapping applies to moves only; drag
  reorder on touch uses menus; the phone top bar truncates long titles.
- **Data:** designs exist only in the browser that made them; there is no import, sync or backup.

## Not done / needs the client

- **Crisp assets:** high-resolution slide images and clean motif artwork (see the hand-over notes in the final
  message). The slide images live in `src/assets/lookbook/images/`; motifs in `src/assets/motifs/`.
- **Official logo vector:** the door mark is traced from the logo image; an SVG would make it exact.
- **Payments and email capture:** deferred by decision; `FEATURES.payments` and `emailGate` are unused switches.
- **Hosting:** not decided (a Cloudflare `wrangler.jsonc` exists in the repo); configure the headers from
  `DEPLOY.md` on the chosen host.
- **Git:** this build did not commit or push; the repository's state is the user's.
- **Physical fulfilment:** none; print-ready PDFs are ready behind `FEATURES.printReadyKeepsakes`.

## Screenshots

Final sweep: `C:\Users\harikrishnan.a\AppData\Local\Temp\claude\s\640491215056\scratchpad\final-sweep\`
(temporary folder; copy it if you want to keep it).
