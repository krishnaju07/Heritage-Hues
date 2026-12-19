/*
 * Standalone SVG previews of garment views for library tiles, pickers and the
 * lab: filled regions, border bands as thick strokes clipped to their regions,
 * optional fold lines, dashed stitch lines, details and the outline. This is a
 * flat illustration only; the textile render (prints, folds, texture) is the
 * engine's job (§8.7).
 */
import { ARTBOARD, LIMITS } from '@/constants';
import { AppError } from '@/utils';
import { builtPathBounds } from './_build/path.js';

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const isHex = (value) => typeof value === 'string' && HEX.test(value);
const DEFAULT_INK = '#2a221f';
const LIGHT_INK = '#efe6d8';

/** Distinct, calm tones for showing how a garment is divided into regions. */
export const PREVIEW_TONES = Object.freeze([
  '#e7d3b3',
  '#c98f6b',
  '#9db08c',
  '#8ea3bf',
  '#d8b25c',
  '#b97b8a',
  '#7f9c9a',
  '#d9c6e0',
  '#a7896b',
  '#c4cf9a',
  '#e0a98f',
  '#93867a',
]);

const escapeXml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch],
  );

const fmt = (value) => String(Math.round(value * 10) / 10);

/** WCAG relative luminance of a hex colour (alpha ignored). */
function luminance(hex) {
  const h = hex.slice(1);
  const full = h.length <= 4 ? [...h.slice(0, 3)].map((c) => c + c).join('') : h.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

let sequence = 0;

function frameOf(view, frame, padding) {
  if (frame !== 'garment') return { x: 0, y: 0, width: ARTBOARD.width, height: ARTBOARD.height };
  const b = builtPathBounds(view.silhouette);
  return {
    x: b.x - padding,
    y: b.y - padding,
    width: b.width + padding * 2,
    height: b.height + padding * 2,
  };
}

function regionFills(view, garment, colors) {
  return view.regions.map((r, i) => {
    const style = garment.defaults.regions[r.id];
    const fill = isHex(colors?.[r.id])
      ? colors[r.id]
      : isHex(style?.color)
        ? style.color
        : PREVIEW_TONES[i % PREVIEW_TONES.length];
    return {
      region: r,
      fill,
      visible: style?.visible !== false,
      opacity: Number.isFinite(style?.opacity) ? style.opacity : 1,
    };
  });
}

/** Light lines on a dark garment so seams and details stay legible. */
function detailInkFor(fills, ink) {
  const largest = fills.reduce(
    (best, f) => {
      const b = builtPathBounds(f.region.path);
      const area = b.width * b.height;
      return area > best.area ? { area, fill: f.fill } : best;
    },
    { area: -1, fill: null },
  );
  return largest.fill && luminance(largest.fill) < 0.06 ? LIGHT_INK : ink;
}

function regionMarkup(fills, ink) {
  return fills
    .filter((f) => f.visible)
    .map(({ region: r, fill, opacity }) => {
      const shade =
        r.shade > 0
          ? `<path d="${r.path}" fill="#000" fill-opacity="${fmt(r.shade * 0.45)}"/>`
          : '';
      return (
        `<path data-region="${escapeXml(r.id)}" d="${r.path}" fill="${fill}" fill-opacity="${opacity}" ` +
        `stroke="${ink}" stroke-opacity="0.35" stroke-width="0.6" vector-effect="non-scaling-stroke"/>${shade}`
      );
    })
    .join('');
}

/**
 * Paint for a band: its ground when it has one, otherwise the first motif layer's
 * colour drawn as a dashed rhythm so it reads as a row of motifs, not a stripe.
 */
function bandPaint(style, requested) {
  if (isHex(requested)) return { color: requested, rhythm: false };
  if (isHex(style?.background)) return { color: style.background, rhythm: false };
  const layer = style?.layers?.find((l) => l.visible !== false);
  if (isHex(layer?.colors?.primary)) return { color: layer.colors.primary, rhythm: true };
  if (isHex(style?.lines?.outer?.color)) return { color: style.lines.outer.color, rhythm: false };
  return { color: '#a8823f', rhythm: false };
}

function bandMarkup(view, garment, { borders, borderColors, prefix }) {
  if (borders === 'none') return { defs: '', body: '' };
  const regionPaths = new Map(view.regions.map((r) => [r.id, r.path]));
  const clips = new Map();
  const body = view.borders
    .map((b) => {
      const style = garment.defaults.borders[b.id];
      if (borders === 'defaults' && !style?.visible) return '';
      const requested = borderColors?.[b.id];
      if (requested === null) return '';
      const { color, rhythm } = bandPaint(style, requested);
      const width = Number.isFinite(style?.width) ? style.width : LIMITS.borderWidth.default;
      const key = b.clip.join('|');
      if (!clips.has(key)) clips.set(key, `${prefix}-clip-${clips.size}`);
      const strokeWidth = b.side === 'center' ? width : width * 2;
      const dashes = rhythm ? ` stroke-dasharray="${fmt(width * 0.72)} ${fmt(width * 0.38)}"` : '';
      return (
        `<path data-border="${escapeXml(b.id)}" d="${b.path}" fill="none" stroke="${color}" stroke-opacity="0.92" ` +
        `stroke-width="${fmt(strokeWidth)}" stroke-linecap="butt" stroke-linejoin="round"${dashes} clip-path="url(#${clips.get(key)})"/>`
      );
    })
    .join('');
  const defs = [...clips.entries()]
    .map(([key, id]) => {
      const paths = key
        .split('|')
        .map((rid) => regionPaths.get(rid))
        .filter(Boolean)
        .map((d) => `<path d="${d}"/>`)
        .join('');
      return `<clipPath id="${id}">${paths}</clipPath>`;
    })
    .join('');
  return { defs, body };
}

function foldMarkup(view) {
  return view.folds
    .map((f) => {
      const color = f.kind === 'valley' ? '#000' : '#fff';
      const opacity = fmt((f.kind === 'valley' ? 0.22 : 0.45) * f.strength + 0.08);
      return `<path d="${f.path}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    })
    .join('');
}

function detailMarkup(view, ink) {
  const seams = view.seams
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${ink}" stroke-opacity="0.5" stroke-width="0.8" stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>`,
    )
    .join('');
  const details = view.details
    .map((d) => {
      if (d.kind === 'button') {
        return `<circle cx="${fmt(d.x)}" cy="${fmt(d.y)}" r="${fmt(d.r)}" fill="#f4efe6" stroke="${DEFAULT_INK}" stroke-width="0.9" vector-effect="non-scaling-stroke"/>`;
      }
      const width = d.kind === 'tie' ? 1.4 : 0.9;
      const opacity = d.kind === 'pleat' ? 0.55 : 0.8;
      return `<path d="${d.path}" fill="none" stroke="${ink}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    })
    .join('');
  return seams + details;
}

/**
 * Standalone SVG markup for one view of a garment.
 * @param {object} garment GarmentDef (§5)
 * @param {'front'|'back'} viewId
 * @param {object} [options]
 * @param {Record<string, string>} [options.colors] region id → hex; defaults to the garment's original colours
 * @param {Record<string, string|null>} [options.borderColors] slot id → hex; null hides that band
 * @param {'defaults'|'all'|'none'} [options.borders] bands visible in the defaults (default), every slot, or none
 * @param {boolean} [options.folds] draw fold lines faintly (default false)
 * @param {'artboard'|'garment'} [options.frame] viewBox of the whole artboard (default) or fitted to the garment
 * @param {number} [options.padding] padding of a fitted frame, garment units (default 40)
 * @param {string|null} [options.background] artboard fill (hex) or none
 * @param {string} [options.ink] outline colour (hex); seams and details switch to a light ink on dark garments
 * @param {string} [options.title] accessible name (default "<name>, front view")
 * @param {string} [options.idPrefix] prefix for clip-path ids (unique per document by default)
 * @returns {string} `<svg>` markup
 */
export function buildGarmentPreviewSvg(garment, viewId, options = {}) {
  const view = garment?.views?.[viewId];
  if (!view) throw new AppError('garments/unknown-view', 'This garment view could not be drawn.');
  const {
    colors,
    borderColors,
    borders = 'defaults',
    folds = false,
    frame = 'artboard',
    padding = 40,
  } = options;
  const ink = isHex(options.ink) ? options.ink : DEFAULT_INK;
  sequence += 1;
  const prefix = String(options.idPrefix ?? `hg-${garment.id}-${viewId}-${sequence}`).replace(
    /[^a-z0-9-]/gi,
    '',
  );
  const box = frameOf(view, frame, Number.isFinite(padding) ? padding : 40);
  const title = options.title ?? `${garment.name}, ${viewId} view`;
  const fills = regionFills(view, garment, colors);
  const detailInk = detailInkFor(fills, ink);
  const bands = bandMarkup(view, garment, { borders, borderColors, prefix });
  const background = isHex(options.background)
    ? `<rect x="${fmt(box.x)}" y="${fmt(box.y)}" width="${fmt(box.width)}" height="${fmt(box.height)}" fill="${options.background}"/>`
    : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fmt(box.x)} ${fmt(box.y)} ${fmt(box.width)} ${fmt(box.height)}" ` +
    `role="img" aria-label="${escapeXml(title)}"><title>${escapeXml(title)}</title>` +
    `<defs>${bands.defs}</defs>${background}` +
    `<path d="${view.silhouette}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` +
    regionMarkup(fills, detailInk) +
    bands.body +
    (folds ? foldMarkup(view) : '') +
    detailMarkup(view, detailInk) +
    `<path d="${view.silhouette}" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` +
    `</svg>`
  );
}
