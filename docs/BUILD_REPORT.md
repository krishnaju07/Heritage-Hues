# Build report — Heritage Hues by Nilaya Creative

**DRAFT, 19 Dec 2026.** Every item marked **PENDING FINAL GATE** is filled in by the orchestrator after the final
run.

## Summary

Heritage Hues is a browser-only keepsake studio for Nilaya Creative. Visitors see Rupa V's lookbook *Hues
Collection 1 — Where Ajrakh Meets Kalamkari* (10 looks and the Print Archive). They choose a keepsake frame and
dress it in prints, motifs, borders and colour stories. Then they download it free, at its exact size, signed "The
inspiration is ours. The expression is yours."

- There is no backend, no account, no email gate and no payment. Data stays in the browser.
- The full garment studio (10 garments) is built and kept behind `FEATURES.garmentStudio = false` (DECISIONS 20).

## What was built

| Area | What exists |
|---|---|
| Visitor flow (DECISIONS 20–21, `docs/EXPERIENCE.md`) | Home: editorial hero with a slideshow of the 10 looks, "Play with the possibilities.", "What will you create?". Then the question and frame chooser (`features/experience`), the frame studio and Keep it. **PENDING FINAL GATE:** confirm the `/create` route, frame mode and the signature line on downloads (still being wired in when this draft was written). |
| Frames | 7 frames in `src/assets/garments/frames/`: bookmark, mini print, postcard, magnet, A5 print, wallpaper, social card. Exact-size export via `exportFrame`. |
| Atelier (editor) | Konva canvas (select, drag, resize, rotate, guides, zoom, pan, pinch, compare, loupe), library, inspector, Layers, shortcuts, autosave, 120-step undo. Desktop, tablet and phone layouts. |
| Export | Keepsakes in 9 formats × 4 templates; design files (canvas up to 4×, pattern tile, border strip, motif, presentation). Multi-file downloads as one ZIP. 300 dpi PDF tier built, switched off. |
| Engine | One pure canvas renderer for the canvas, thumbnails, keepsakes and exports: prints, warps, borders on curves, folds and shading, weaves, PDF writer. Exports yield to the browser while rendering. |
| Content | 65 motifs, 25 border presets, 36 print presets (incl. Print Archive 01–10), 10 textures, 20 palettes, 10 garments, 7 frames, 10 lookbook looks with 40 photos. |
| Shell and site | Lazy routes with prefetching, route error screen, welcome door and doorframe transitions, Projects, Collections, 404. |
| Quality | Vitest suites next to the code, content validation tests, Playwright + axe in `e2e/`, QA scripts in `scripts/qa/`. |

Decisions and reasons: [`DECISIONS.md`](DECISIONS.md). Hosting: [`DEPLOY.md`](DEPLOY.md).

## Verification

| Check | Command | Result |
|---|---|---|
| Unit and integration tests | `npm test` | **PENDING FINAL GATE** |
| Lint | `npm run lint` | **PENDING FINAL GATE** |
| Build | `npm run build` | **PENDING FINAL GATE** |
| End-to-end | `npm run test:e2e` | **PENDING FINAL GATE** |
| Accessibility (axe, WCAG 2.1 AA, serious/critical) | inside `npm run test:e2e` | **PENDING FINAL GATE** |
| Manual check: 375 / 768 / 1280 px, light, dark, reduced motion | — | **PENDING FINAL GATE** |

Checks run while writing the docs, on a scratch build in the session scratchpad:
- The build passed. `npm run preview` served `index.html` for deep links.
- In Chrome, the documented CSP produced no violations on home, the collection, the studio or the Export Studio.
- A `--base=/atelier/` build loads its assets but shows the 404 page, because the router has no `basename`.
- Earlier runs showed two problems; confirm both are fixed at the final gate:
  - 22 lookbook remix tests failed after `PrintLayer.name` was added;
  - `npm run lint` reported 2 errors in `e2e/support/fixtures.js`.

## Known limitations

- **Performance:**
  - the first render of a view at a new size takes 37–232 ms;
  - cold flare and drape warps take about 43 ms;
  - a 4× export peaks at roughly 600–700 MB of memory.
- **Fidelity:**
  - garments and frames are illustrations, with no cloth simulation;
  - tile exports ignore grain and angle;
  - SVG recolouring misses implicit or inherited fills;
  - uploaded SVGs lose filters, images and animation.
- **Content:**
  - Print Archive presets are vector recreations, not copies (01 sparser, 02 simpler);
  - lookbook photos are at most about 640 px wide, so large plates are soft on high-DPI screens;
  - there is no per-frame geometry test; check new frames in the `frames-gallery` lab view.
- **Interaction:**
  - fully clipped motifs can't be clicked (use the Layers list);
  - snapping applies to moves only;
  - drag reorder does not work on touch (menus cover it);
  - iOS Safari has no long-press context menu;
  - the EyeDropper exists only in Chromium browsers.
- **Data:**
  - designs exist only in the browser that made them;
  - there is no export, import, sync or backup, and clearing site data deletes everything.

## Not done / needs the client

- **Official logo vector file.** The door mark was traced from the brand sheet image.
- **Payments and email capture.** Deferred by decision (DECISIONS 12, 14, 15). `FEATURES.payments` and
  `emailGate` are unused placeholders. Paid files need a provider and a server step.
- **Hosting choice.** Not decided. A Cloudflare `wrangler.jsonc` exists; security headers are not configured
  anywhere yet (see `DEPLOY.md`). A sub-path deploy needs the router `basename` change.
- **Git repository.** The brief says it is not initialised, but a repo now exists on `main` with a GitHub remote.
  DECISIONS 1 ("no git history") is out of date.
- **Physical fulfilment.** No print partner, ordering or shipping. Print-ready PDFs are ready behind
  `FEATURES.printReadyKeepsakes`.
- **To confirm:**
  - transition timing (DESIGN_SYSTEM says ~550 ms; the code uses 720 ms);
  - higher-resolution lookbook photos, optional.

## Screenshots

**PENDING FINAL GATE:** where the final screenshot set is stored.
