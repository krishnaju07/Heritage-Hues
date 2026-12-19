# Decisions

Decisions taken while building, with the reason. Newest last.

1. **Replaced Free Hit Studio in place** (user's choice, 19 Dec 2026). A source backup was kept outside the repo
   (scratchpad `free-hit-studio-backup.tgz`); there is no git history.
2. **Vector technical flats with fold displacement, shading and procedural fabric texture** (user's choice). No
   licensed photo mockups exist; flats are the textile-industry standard and are presented honestly as illustrations.
3. **The PDF's content is the built-in sample collection** (user's choice): the 10 looks (photos cropped from the
   pages, verbatim titles, descriptions, fabric, details, seasons) credited to Rupa V, and the Print Archive
   recreated as vector print presets.
4. **Konva + react-konva** over Fabric.js: declarative nodes driven by one immutable document in Zustand make
   undo/redo, autosave and validation simple; Konva's Transformer covers resize/rotate/multi-select. Garment
   rendering stays in a pure engine so export does not depend on the editor.
5. **Pure engine (`src/engine`) added to the suggested folder structure**, because rendering must be shared by the
   canvas, thumbnails, keepsakes and every export without importing React or stores.
6. **`src/model` added** for document factories, pure operations and validation (used by stores and services).
7. **Fonts: Playfair Display (variable) + Inter (variable), self-hosted** — Playfair matches the PDF's headings.
8. **Dependencies added (pinned):** zustand 5.1.0 (state, asked for in the brief), konva 10.14.0 + react-konva
   19.3.2 (canvas, asked for), @fontsource-variable/playfair-display 5.3.1 (type). Removed Free Hit's 20 font
   packages and lenis. All versions pinned exactly.
9. **`@theme static`** so every colour token is emitted as a CSS variable even when no utility uses it (inline
   styles and canvas code read them).
10. **Security lessons carried over** from the Free Hit audit: one strict image-src guard, SVG upload sanitising,
    header-based decode-size limits before decoding, control-character stripping in all user text, CSP headers file.
11. **Keepsakes are first-class outputs** (client notes, 19 Dec 2026): visitors keep their design as bookmarks,
    prints, postcards, wallpapers, social cards or magnets. Professional exports (pattern tile, border artwork,
    collection presentation) remain for designers.
12. **Freemium gate is a seam until providers are chosen.** Email capture and payments need accounts, keys and
    money decisions from the client, so nothing pretends to collect emails or take payment before that is
    configured. Note: everything renders in the browser, so a client-side gate is a soft gate; strong protection
    of paid high-resolution files needs a server step (signed download or server-side render).
13. **Brand: "Heritage Hues" by Nilaya Creative** (user's choice). The design tool is "the Atelier"; the lookbook keeps
    its name "Hues Collection 1 — Where Ajrakh Meets Kalamkari". Names live in `src/config/brand.js`.
14. **No email gate for launch** (user's choice): free keepsake downloads are open. `FEATURES.emailGate = false`.
15. **Free only for launch; print-ready keepsakes behind a switch** (user's choice). The 300 dpi PDF keepsake export
    is built but `FEATURES.printReadyKeepsakes = false` and `FEATURES.payments = false` until the trial shows
    interest and a provider is chosen.
16. **Host-neutral static build** (hosting not decided): no server functions; README covers SPA fallback and the
    security headers to set on whichever host is chosen.
17. **Nilaya Creative palette** (client, 19 Dec 2026): warm ivory #F7F3EC backgrounds, near-black #1C1C1E text,
    earth palette for headlines and actions (Umber #6E3B2C headlines, Deep Earth #4A2C24 primary, Cinnamon #8C4A2F
    small accents, Sandstone #D9A679 decoration). The logo terracotta #B05C37 is reserved for the logo
    (`--color-brand`) so "the logo is the highlight". Dark studio mode uses the Midnight Line neutrals
    (#0A0A0A, #1C1C1E, #3A3A3C, #B0B0B0, #EDEAE3). All text pairs ≥ 4.5:1.
18. **Open-door transitions** (client): the Nilaya Creative logo (charcoal #2F2C27 frame, terracotta #B05C37 door,
    wordmark "nilaya creative", tagline "rough becomes remarkable") drives transitions: the mark draws
    in while loading, and entering the Atelier or changing pages opens a door panel on its hinge to reveal the
    next screen; reduced motion gets a crossfade. The mark is redrawn from the brand sheet in
    `src/assets/brand/doorMark.js`, traced from the official logo image (the vector file is still welcome).
19. **Door vs frame** (client, 19 Dec 2026): the logo door opening means "everyone is welcome" and plays once on
    arrival; moving between pages uses only the doorframe ("you are in the right place, go room to room"): the next
    page is revealed through the frame opening as the frame scales past the viewport. Reduced motion: crossfade.
