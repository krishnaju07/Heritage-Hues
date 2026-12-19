# Deploying Heritage Hues

The production build is a static site: HTML, JavaScript, CSS, fonts and images. There is no server code, no
database and no environment variable to set, so any static host can serve it. The host needs three things:

1. **SPA fallback**: send `index.html` for any path that is not a file, so links such as `/studio/new?garment=kurta`
   or `/collections/where-ajrakh-meets-kalamkari` work on reload.
2. **Cache headers**: cache hashed files forever, and revalidate `index.html` on every visit.
3. **Security headers**, including the Content-Security-Policy below.

Serve the site over HTTPS. IndexedDB, the EyeDropper API and HSTS all expect a secure origin.

## Contents

- [Build](#build)
- [Headers](#headers)
- [Why the CSP looks like this](#why-the-csp-looks-like-this)
- [Roll out the CSP with Report-Only first](#roll-out-the-csp-with-report-only-first)
- [Host configurations](#host-configurations): [Netlify](#netlify), [Vercel](#vercel),
  [Cloudflare Workers](#cloudflare-workers), [nginx](#nginx), [Apache](#apache)
- [Deploying under a sub-path](#deploying-under-a-sub-path)
- [After deploying](#after-deploying)

## Build

```bash
npm install
npm run build
npm run preview   # serves dist/ on http://localhost:4173 with SPA fallback, to check before uploading
```

`dist/` then contains:

| Path | What | Cache |
|---|---|---|
| `dist/index.html` | the only HTML page; module script and stylesheet tags, no inline script or style | revalidate every time |
| `dist/assets/*` | JS chunks, CSS, WOFF2 fonts, lookbook WebP photos; every file name carries a content hash | one year, immutable |
| `dist/favicon.svg` | copied from `public/` as is (no hash) | short, or revalidate |

Vendor code is split into long-lived chunks (`vendor-react`, `vendor-router`, `vendor-motion`, `vendor-konva`; see
`vite.config.js`). Returning visitors keep them across deploys that only change app code.

The component lab (`lab.html`, `src/dev/`) is not part of the build.

## Headers

Set these on every response, including `index.html`, the SPA fallback and error pages.

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (HTTPS only; add `preload` only once you mean to submit the domain to the HSTS preload list) |

And these cache headers:

| Path | `Cache-Control` |
|---|---|
| `/assets/*` | `public, max-age=31536000, immutable` |
| `index.html` and every SPA fallback response | `no-cache` (the browser may keep a copy but must revalidate) |

Why `index.html` must revalidate: it names the current hashed files. A cached old copy would request an entry
script that the new deploy no longer has, and the page would stay blank. A tab that is already open is covered
separately. Pages are prefetched shortly after load, so an open tab usually keeps working. If it does fail to fetch
a page chunk after a deploy, the router's error screen (`src/app/RouteError.jsx`) says "A new version is ready" and
offers a reload.

Send the CSP as an HTTP header, not a `<meta>` tag: `frame-ancestors` is ignored in a meta tag.
`frame-ancestors 'none'` already stops other sites from framing the Atelier. Add `X-Frame-Options: DENY` only if you
must support very old browsers.

`X-Content-Type-Options: nosniff` and module scripts both need correct MIME types. Make sure the host serves `.js` as
`text/javascript` (or `application/javascript`), `.css` as `text/css`, `.woff2` as `font/woff2`, `.webp` as
`image/webp` and `.svg` as `image/svg+xml`.

## Why the CSP looks like this

Each directive was checked against the code and against a real browser. The scratch build was served with exactly
this policy and loaded in Chrome: the welcome door, home, the sample collection, a new kurta in the studio, a theme
switch and the Export Studio with its keepsake previews. That run produced no CSP violations.

- **`default-src 'none'`**: deny everything not listed below.
- **`script-src 'self'`**: Vite emits only external module scripts (`<script type="module" src="/assets/…">`). There
  is no inline script, no `eval` and no third-party script. Nothing in `src/` loads remote code.
- **`style-src 'self' 'unsafe-inline'`**: the stylesheet is a file, but `'unsafe-inline'` is kept as a safety
  margin:
  - The theme switch (`src/components/common/theme/applyDocumentTheme.js`) turns transitions off for one frame. It
    uses a constructed stylesheet where the browser supports one. In older browsers (Safari before 16.4, Firefox
    before 101) it falls back to adding a `<style>` element, which `style-src 'self'` alone would block.
  - React `style` props, Framer Motion, Konva and the page transitions set styles through the CSSOM
    (`element.style…`). CSP does not block CSSOM writes, so these work either way.
  - In the Chrome run, a second Report-Only policy with plain `style-src 'self'` reported nothing from the app. A
    deliberately injected `<style>` and `style` attribute were reported, which shows the check works.
  - The risk is low: scripts stay locked to `'self'`, and the app never renders user-supplied HTML (uploaded SVGs
    are sanitised and drawn as images). To drop `'unsafe-inline'`, test `style-src 'self'` in Report-Only on the
    browsers you support first.
- **`img-src 'self' data: blob:`**: the app makes images at runtime.
  - `data:` covers SVG data URLs for garment previews (`components/preview/GarmentPreview.jsx`), library and
    inspector thumbnails (`components/library/thumbCache.js`, `components/inspector/controls/SourceThumb.jsx`),
    PNG data URLs from canvases (`thumbRenderers.js`, `usePresetPreview.js`), stored thumbnails (WebP data URLs,
    `services/thumbnails`), re-encoded uploads (`services/uploads/raster.js`) and the paper-grain texture in
    `src/styles/index.css`.
  - `blob:` covers engine renders shown as images (`components/preview/previewRenderer.js`, Export Studio previews
    and thumbnails), motif rasterising (`engine/motif/rasterize.js`) and downloads (`engine/export/blob.js`).
  - The Chrome run counted 5 `blob:` and 18 `data:` images with the Export Studio open.
- **`font-src 'self' data:`**: Inter and Playfair Display are self-hosted WOFF2 files in `dist/assets/` (no Google
  Fonts). `data:` is a margin for inlined font data.
- **`connect-src 'self'`**: the app makes no network requests (no `fetch`, XHR, beacon or WebSocket in `src/`).
  `'self'` is kept instead of `'none'` so dev tooling and future same-origin endpoints are not surprised.
- **`object-src 'none'`, `frame-src 'none'`**: no plugins, no iframes.
- **`base-uri 'none'`, `form-action 'none'`**: no `<base>` and no form posts; forms are handled in script.
- **`frame-ancestors 'none'`**: nobody may frame the site (clickjacking).
- **`upgrade-insecure-requests`**: any stray `http:` subresource is fetched over HTTPS. Leave it out when testing on
  plain `http://localhost`.

**Permissions-Policy** turns off features the app never uses. The EyeDropper (colour picker) and Fullscreen
(present mode) are not listed, so they stay available. **COOP `same-origin`** isolates the window from cross-origin
popups; the app opens none. Downloads use `<a download>` on blob URLs, which these headers do not affect.

## Roll out the CSP with Report-Only first

1. Deploy with the policy in `Content-Security-Policy-Report-Only` (same value) instead of
   `Content-Security-Policy`.
2. Use the site in each browser you support: home, collections, the studio (add a motif, upload a PNG and an SVG,
   switch theme), Keep & export (preview, download a keepsake, download all formats).
3. Watch the DevTools console for "Content Security Policy" reports. There is no backend to receive `report-to`
   reports, so the console is where they appear.
4. When nothing is reported, rename the header to `Content-Security-Policy`. You can keep a stricter Report-Only
   policy (for example without `'unsafe-inline'`) running beside it to test the next step.

## Host configurations

These snippets are ready to copy. None of these files exist in the repo yet, except `wrangler.jsonc`. They were not
run against live hosts here, so check the response headers after the first deploy (see
[After deploying](#after-deploying)).

Netlify, Vercel and Cloudflare send HTML with a revalidating `Cache-Control` (`max-age=0, must-revalidate`) by
default. Their snippets therefore only add the long cache for `/assets/*`. That avoids two rules both setting
`Cache-Control` on one response, which some hosts merge into one comma-joined header. Confirm the defaults in the
response headers after deploying.

### Netlify

`netlify.toml` at the repository root:

```toml
[build]
  command = "npm run build"
  publish = "dist"

# SPA fallback: real files win, everything else gets index.html with a 200.
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    Cross-Origin-Opener-Policy = "same-origin"
    Strict-Transport-Security = "max-age=31536000; includeSubDomains"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

### Vercel

`vercel.json` at the repository root:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" },
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains" }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    }
  ]
}
```

Vercel serves real files before applying `rewrites`, so `/assets/…` and `/favicon.svg` are never rewritten.

### Cloudflare Workers

The repo already has `wrangler.jsonc`. It deploys `./dist` as static assets with no Worker script and
`not_found_handling: "single-page-application"`, which is the SPA fallback. Its `build.command` runs `npm run build`
before every deploy, so a git deploy needs no build command in the dashboard. Its `name` (`heritage-hues`) must
match the Workers project name in the Cloudflare dashboard.

For headers, add a `public/_headers` file. Vite copies `public/` into `dist/`, where Cloudflare reads it:

```
/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

The same `_headers` format works on Netlify, if you prefer it to the `[[headers]]` blocks above.

### nginx

In nginx, an `add_header` inside a `location` block discards every `add_header` inherited from the `server` block.
Keep the security headers in a snippet and include it in each location.

`/etc/nginx/snippets/heritage-hues-headers.conf`:

```nginx
add_header Content-Security-Policy "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

Server block:

```nginx
server {
  listen 443 ssl;
  server_name atelier.example.com;
  # ssl_certificate / ssl_certificate_key …

  root /var/www/heritage-hues/dist;
  index index.html;

  # Hashed build output: cache for a year, never fall back to index.html.
  location /assets/ {
    include snippets/heritage-hues-headers.conf;
    add_header Cache-Control "public, max-age=31536000, immutable" always;
    try_files $uri =404;
  }

  # Everything else: the file if it exists, otherwise the SPA shell.
  location / {
    include snippets/heritage-hues-headers.conf;
    add_header Cache-Control "no-cache" always;
    try_files $uri $uri/ /index.html;
  }
}

server {
  listen 80;
  server_name atelier.example.com;
  return 301 https://$host$request_uri;
}
```

Check that nginx's `mime.types` maps `woff2` and `webp` (recent versions do).

### Apache

`.htaccess` in the document root (the contents of `dist/`). It needs `mod_headers`; `FallbackResource` is part of
`mod_dir`.

```apache
# SPA fallback: unknown paths are served /index.html.
FallbackResource /index.html

<IfModule mod_headers.c>
  Header always set Content-Security-Policy "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  Header always set Cross-Origin-Opener-Policy "same-origin"
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains" "expr=%{HTTPS} == 'on'"

  <FilesMatch "\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <If "%{REQUEST_URI} =~ m#^/assets/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
</IfModule>

<IfModule mod_mime.c>
  AddType text/javascript .js
  AddType font/woff2 .woff2
  AddType image/webp .webp
</IfModule>
```

## Deploying under a sub-path

To serve the Atelier inside an existing site, for example `https://example.com/atelier/`, three changes are needed.

1. **Build with Vite's `base`.** It prefixes every asset URL in `index.html`, the CSS and the chunks:

   ```bash
   npm run build -- --base=/atelier/
   ```

   This was checked: `index.html` then loads `/atelier/assets/…` and fonts resolve to `/atelier/assets/…`. In Git
   Bash on Windows, run it as `MSYS_NO_PATHCONV=1 npm run build -- --base=/atelier/`. Otherwise Git Bash rewrites
   `/atelier/` into a Windows path inside the build. PowerShell and other shells need nothing extra.
   To make the base permanent, set `base: '/atelier/'` in `vite.config.js`.

2. **Give the router the same base. This is a code change, not made yet.** `src/app/router.jsx` creates the router
   without a `basename`, so under `/atelier/` every route currently shows the 404 page. (Checked: a sub-path build
   served at `/atelier/` rendered "This thread leads nowhere".) The change is:

   ```js
   export const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });
   ```

   `import.meta.env.BASE_URL` is `'/'` in a normal build, so the change is safe for root deploys too. App links use
   router paths (`to="/projects"`), and the error screen's "Back home" is a router `Link`, so both follow the
   basename.

3. **Point the fallback at the sub-path's `index.html`.** For nginx, copy the contents of `dist/` into a folder
   named after the sub-path (here `/var/www/site/atelier/`). Then `root` works without `alias`, which behaves
   unexpectedly with `try_files`:

   ```nginx
   location /atelier/assets/ {
     root /var/www/site;
     include snippets/heritage-hues-headers.conf;
     add_header Cache-Control "public, max-age=31536000, immutable" always;
     try_files $uri =404;
   }
   location /atelier/ {
     root /var/www/site;
     include snippets/heritage-hues-headers.conf;
     add_header Cache-Control "no-cache" always;
     try_files $uri $uri/ /atelier/index.html;
   }
   ```

   For Apache, use `FallbackResource /atelier/index.html` in that folder's `.htaccess`, and match
   `^/atelier/assets/` in the cache rule. On Netlify or Vercel, change
   the rewrite to `/atelier/*` → `/atelier/index.html`.

**Storage is per origin, not per path.** The Atelier on `example.com/atelier/` shares IndexedDB and localStorage
with the rest of `example.com`. It uses the databases `hues-projects`, `hues-collections`, `hues-assets`,
`hues-saved-motifs`, `hues-thumbnails`, the localStorage keys `hues:*` and the sessionStorage key `hues:welcomed`.
Make sure the host site uses none of these names. The host site's CSP also applies to the Atelier's pages if they
share response headers; merge the two policies, or serve the sub-path with its own headers as above.

## After deploying

- Open a deep link directly, for example `/collections/where-ajrakh-meets-kalamkari`, and reload. It should render,
  not show the host's 404.
- In DevTools → Network, check `index.html` (`Cache-Control: no-cache` or `max-age=0, must-revalidate`), any
  `/assets/*.js` file (`max-age=31536000, immutable`) and the security headers on both.
- In DevTools → Console, look for no "Content Security Policy" messages while you use the studio and Keep & export.
- Check that fonts are Playfair Display and Inter (not a fallback serif or sans), and that the lookbook photos load.
- Download a bookmark keepsake and "All formats" (a ZIP).
