# Heritage Hues by Nilaya Creative

Heritage Hues is an in-browser keepsake studio. Its design tool is called the Atelier. Visitors browse Rupa V's
lookbook *Hues Collection 1 — Where Ajrakh Meets Kalamkari*, then pick a keepsake **frame**: bookmark, mini print,
postcard, magnet, A5 print, phone wallpaper or social card. They dress it in Ajrakh and Kalamkari prints, motifs,
borders and colour stories, and download it at its exact size. Every keepsake is signed "The inspiration is ours.
The expression is yours."

There is no backend: designs stay in the visitor's browser. The full garment studio (10 garments) is still in the
code, hidden behind `FEATURES.garmentStudio = false`.

Visitor flow (`docs/EXPERIENCE.md`, DECISIONS 20–21):
1. Home `/` is an editorial hero with a slideshow of the 10 looks, then "Play with the possibilities.", then
   "What will you create?".
2. `/create` asks the question and offers the frame chooser.
3. `/studio/new?garment=frame-<id>` opens the frame studio.
4. **Keep it** downloads the PNG.

`/create` opens at the question; `?step=choose` opens the frame chooser, `?step=show` the swatch-and-look
slideshow, and `?look=01`–`10` or `?print=<print preset id>` preselect a look's print and colour story. Only the
move into `/create` plays the doorframe transition; every other page change is instant.

Stack: React 19, Vite 8, Tailwind CSS v4, Framer Motion, Zustand, Konva, idb-keyval. Plain JavaScript (JSX).

## Quick start

You need Node 20.19+ (or 22.13+) and npm. The e2e tests and QA scripts also need Google Chrome installed.

```bash
npm install
npm run dev        # http://localhost:5173
```

The dev-only component lab is at `/lab.html?view=<file in src/dev/views>`, for example
`/lab.html?view=frames-gallery`. It is not part of the production build.

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Vite dev server on :5173. Run only one per project. |
| `npm run build` | Production build into `dist/`. |
| `npm run preview` | Serves `dist/` on :4173 with SPA fallback. |
| `npm test` | Vitest (jsdom). Narrow it with a path: `npm test -- src/assets`. |
| `npm run test:watch` | Vitest in watch mode. |
| `npm run lint` | ESLint. |
| `npm run test:e2e` | Playwright + axe in `e2e/`. Needs `npm run dev` running; it never starts a server. `E2E_BASE_URL` points it elsewhere. |

On Windows, run Vitest from an uppercase drive path (`Set-Location "D:\krishi\jersey"`); a lowercase `d:` breaks
module resolution. If workers time out on a busy machine, add `--maxWorkers=2`.

## Folder map

```
src/app/          router, providers, RootLayout, RouteError, transitions/ (welcome door, room-to-room frame)
src/config/       brand.js: names, keepsake signature, feature switches
src/constants/    enums and LIMITS shared by validation, UI and engine
src/assets/       pure data: garments/ (+ frames/), motifs, borders, prints, textures, palettes, lookbook, keepsakes, brand
src/engine/       pure canvas renderer for canvas, thumbnails, keepsakes and exports
src/model/        document factories, operations, validation
src/services/     IndexedDB storage, upload sanitising, autosave, thumbnails
src/stores/       Zustand stores (project + undo, editor UI, library, collections, settings)
src/hooks/        generic React hooks
src/components/   UI kit, canvas, toolbar, library, inspector, layouts, brand
src/features/     experience (/create), projects (home), editor (the Atelier), collections, export
src/dev/          component lab (dev only)
e2e/  scripts/  docs/  public/
```

Imports only point down: `utils/constants → assets → engine → model → services → stores → hooks → components →
features → app`. The engine never imports React or stores, so one renderer serves every output.

## Make it yours

| What | Where |
|---|---|
| Brand names | `src/config/brand.js` → `BRAND` (`umbrella`, `product`, `studio`, `lockup`, `tagline`, `lookbook`, `lookbookTitle`, `designer`) |
| Keepsake line | `BRAND.keepsakeSignature`: "The inspiration is ours. The expression is yours." |
| Feature switches | `src/config/brand.js` → `FEATURES` (see below) |
| Colours, type, spacing | `src/styles/index.css`: `@theme static` for light, `[data-theme='dark']` for dark. `--color-brand` is for the logo only. |
| Logo | `src/assets/brand/doorMark.js`; `public/favicon.svg` is a static copy, update both |
| Prints, motifs, borders, palettes, frames | [`docs/ADDING_CONTENT.md`](docs/ADDING_CONTENT.md) |
| Static text not read from `brand.js` | `index.html` (title, description), `src/assets/lookbook/collection.js` (`DESIGNER`, `SERIES`) |

The `FEATURES` switches:
- `garmentStudio` (false): garment customisation is hidden from visitors; frames only.
- `printReadyKeepsakes` (false): shows the 300 dpi PDF tier.
- `emailGate` and `payments` (false): placeholders that no code reads yet.

## Privacy

Everything stays on the device. Designs, uploads and collections are kept in IndexedDB, and preferences
(`hues:*`) in localStorage. The app makes no network requests: there is no `fetch`, analytics or account.
Uploads are checked by magic bytes, raster images are re-encoded (EXIF dropped) and SVGs are sanitised.

## Deploy

`npm run build` and host `dist/` on any static host, with an SPA fallback to `index.html`. Hosts, cache rules and
security headers (CSP) are in [`docs/DEPLOY.md`](docs/DEPLOY.md). A Cloudflare `wrangler.jsonc` is already in the
repo.

## More docs

- `docs/EXPERIENCE.md`: the visitor flow and frames contract; wins over ARCHITECTURE where they differ.
- `docs/ARCHITECTURE.md`: module contracts; §19 "As built".
- `docs/DESIGN_SYSTEM.md`, `docs/DECISIONS.md`, `docs/BUILD_REPORT.md`.
