/*
 * Project → keepsake content: which region print fills the swatch, which
 * border edges the card, which motif is the signature, and the words printed
 * on it (title, season, FABRIC / DETAILS). Pure and synchronous.
 */
import { getBorderPreset } from '@/assets/borders';
import { getTexture } from '@/assets/textures';
import { MOTIF_CATEGORIES, SEASONS } from '@/constants';
import { sanitizeMultiline, sanitizeText } from '@/utils';

const HEX = /^#[0-9a-f]{6}$/i;
const PALETTE_MAX = 8;

/** How a repeat reads in a label: "Eight-point star half-drop". */
const REPEAT_WORDS = Object.freeze({
  grid: 'grid',
  'half-drop': 'half-drop',
  brick: 'brick repeat',
  diamond: 'diamond lattice',
  mirror: 'mirror repeat',
  radial: 'medallion',
  single: 'placement',
  scatter: 'scatter',
});

const visibleLayers = (layers) => (Array.isArray(layers) ? layers.filter((l) => l && l.visible !== false) : []);
const guarded = (lookup, id) => {
  if (typeof id !== 'string') return null;
  const found = lookup(id);
  return found && found.id === id ? found : null;
};

/** A region style that shows: visible, and with at least one visible print when `needPrint`. */
function isShowingRegion(style, needPrint) {
  if (!style || style.visible === false) return false;
  return needPrint ? visibleLayers(style.prints).length > 0 : true;
}

/**
 * The region whose print fills the swatch: the preferred one when it shows,
 * else the first region (garment order) with a visible print, else the first
 * visible region (a plain dyed field).
 * @returns {string|null}
 */
export function pickPrintRegion(project, garment, preferredId = null) {
  const ids = (garment?.regions ?? []).map((r) => r.id).filter((id) => project.regions[id]);
  if (preferredId && ids.includes(preferredId) && isShowingRegion(project.regions[preferredId], false)) return preferredId;
  return ids.find((id) => isShowingRegion(project.regions[id], true)) ?? ids.find((id) => isShowingRegion(project.regions[id], false)) ?? null;
}

/** A border style that draws something. */
export function isShowingBorder(style) {
  if (!style || style.visible === false) return false;
  const lines = style.lines ?? {};
  return visibleLayers(style.layers).length > 0 || Boolean(style.background) || Boolean(lines.outer?.visible || lines.inner?.visible);
}

/**
 * The border that edges the card: the preferred slot when it shows, else the
 * first showing slot with decorative layers, else any showing slot.
 * @returns {string|null}
 */
export function pickBorderSlot(project, garment, preferredId = null) {
  const ids = (garment?.borders ?? []).map((b) => b.id).filter((id) => project.borders[id]);
  if (preferredId && ids.includes(preferredId) && isShowingBorder(project.borders[preferredId])) return preferredId;
  const showing = ids.filter((id) => isShowingBorder(project.borders[id]));
  return showing.find((id) => visibleLayers(project.borders[id].layers).length > 0) ?? showing[0] ?? null;
}

/**
 * The design's signature motif: the main print's motif, else the border's,
 * else the first placed motif.
 * @returns {{ source: object, colors: object } | null}
 */
export function pickSignatureMotif(project, regionId, slotId) {
  const print = regionId ? visibleLayers(project.regions[regionId]?.prints)[0] : null;
  if (print?.source) return { source: print.source, colors: print.colors ?? {} };
  const border = slotId ? visibleLayers(project.borders[slotId]?.layers)[0] : null;
  if (border?.source) return { source: border.source, colors: border.colors ?? {} };
  const placed = [...project.motifs.front, ...project.motifs.back].find((m) => m && m.visible !== false && m.source);
  return placed ? { source: placed.source, colors: placed.colors ?? {} } : null;
}

/**
 * Regions a person can choose for the swatch: visible ones, printed first.
 * @returns {Array<{ id: string, label: string, printed: boolean }>}
 */
export function listKeepsakeRegions(project, garment) {
  const out = (garment?.regions ?? [])
    .filter((r) => isShowingRegion(project.regions[r.id], false))
    .map((r) => ({ id: r.id, label: r.label, printed: isShowingRegion(project.regions[r.id], true) }));
  return [...out.filter((r) => r.printed), ...out.filter((r) => !r.printed)];
}

/**
 * Border slots a person can choose for bands and frames (only those that draw).
 * @returns {Array<{ id: string, label: string }>}
 */
export function listKeepsakeBorders(project, garment) {
  return (garment?.borders ?? []).filter((b) => isShowingBorder(project.borders[b.id])).map((b) => ({ id: b.id, label: b.label }));
}

/** Name and category of a source, from the library or the person's uploads. */
export function describeSource(source, resolvers) {
  if (source?.kind === 'motif') {
    const motif = resolvers?.getMotif?.(source.motifId);
    return motif ? { name: sanitizeText(motif.name, 60), category: motif.category ?? null } : null;
  }
  if (source?.kind === 'asset') {
    const asset = resolvers?.getAsset?.(source.assetId);
    return asset ? { name: sanitizeText(asset.name, 60) || 'Your motif', category: null } : null;
  }
  return null;
}

/** Multi-line notes ("Wrap bodice\nCape sleeves") as one line with lookbook separators. */
const asNoteLine = (value, max) =>
  sanitizeText(
    String(typeof value === 'string' ? value : '')
      .split(/\s*\n+\s*/)
      .filter(Boolean)
      .join(' · '),
    max,
  );

const categoryLabel = (id) => MOTIF_CATEGORIES.find((c) => c.id === id)?.label ?? null;
const capitalise = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

/** "Silk · Ajrakh print", from the fabric texture and the main motif's craft. */
function deriveFabric(project, mainMotif) {
  const texture = guarded(getTexture, project.fabric?.textureId);
  const craft = categoryLabel(mainMotif?.category);
  return [texture?.name, craft ? `${craft} print` : null].filter(Boolean).join(' · ');
}

/** "Eight-point star half-drop · Kangura border · 3 placed motifs". */
function deriveDetails(project, { regionId, slotId, resolvers }) {
  const parts = [];
  const print = regionId ? visibleLayers(project.regions[regionId]?.prints)[0] : null;
  const printName = print ? describeSource(print.source, resolvers)?.name : null;
  if (printName) parts.push(capitalise(`${printName} ${REPEAT_WORDS[print.repeat] ?? 'print'}`));
  const border = slotId ? project.borders[slotId] : null;
  if (border) {
    const preset = guarded(getBorderPreset, border.presetId);
    const layerName = describeSource(visibleLayers(border.layers)[0]?.source, resolvers)?.name;
    const name = preset?.name ?? (layerName ? `${layerName} border` : null);
    if (name) parts.push(capitalise(name));
  }
  const placed = project.motifs.front.length + project.motifs.back.length;
  if (placed > 0) parts.push(`${placed} placed motif${placed === 1 ? '' : 's'}`);
  return parts.join(' · ');
}

/** Colour story chips: the project palette, topped up with region dyes. */
export function derivePalette(project, garment) {
  const out = [];
  const add = (color) => {
    if (typeof color !== 'string' || !HEX.test(color)) return;
    const hex = color.toLowerCase();
    if (!out.includes(hex) && out.length < PALETTE_MAX) out.push(hex);
  };
  (project.palette ?? []).forEach(add);
  if (out.length < 4) (garment?.regions ?? []).forEach((r) => add(project.regions[r.id]?.color));
  return out;
}

/**
 * @typedef {object} KeepsakeContent
 * @property {string|null} regionId     region whose print fills swatches
 * @property {object|null} region       its RegionStyle
 * @property {string|null} slotId       border slot used for bands and frames
 * @property {object|null} border       its BorderStyle
 * @property {{ source: object, colors: object } | null} motif   signature motif
 * @property {string} title  @property {string} line  @property {string} description
 * @property {string} fabric  @property {string} details
 * @property {string|null} season        season label, e.g. "Spring / Summer"
 * @property {string} garmentName
 * @property {string[]} palette
 */

/**
 * @param {{ project: object, garment: object, text?: { title?: string, line?: string }, options?: { regionId?: string|null, slotId?: string|null }, resolvers?: object }} params
 * @returns {KeepsakeContent}
 */
export function resolveKeepsakeContent({ project, garment, text = {}, options = {}, resolvers }) {
  const regionId = pickPrintRegion(project, garment, options.regionId);
  const slotId = pickBorderSlot(project, garment, options.slotId);
  const motif = pickSignatureMotif(project, regionId, slotId);
  const mainMotif = motif ? describeSource(motif.source, resolvers) : null;
  const look = project.look ?? {};
  const garmentName = sanitizeText(garment?.name, 60) || 'Garment';

  return {
    regionId,
    region: regionId ? project.regions[regionId] : null,
    slotId,
    border: slotId ? project.borders[slotId] : null,
    motif,
    title: sanitizeText(text.title, 60) || sanitizeText(project.name, 60) || garmentName,
    line: sanitizeText(text.line, 60),
    description: sanitizeMultiline(look.description, 600) || sanitizeText(garment?.description, 240),
    fabric: asNoteLine(look.fabric, 160) || deriveFabric(project, mainMotif),
    details: asNoteLine(look.details, 160) || deriveDetails(project, { regionId, slotId, resolvers }),
    season: SEASONS.find((s) => s.id === look.season)?.label ?? null,
    garmentName,
    palette: derivePalette(project, garment),
  };
}

/**
 * Words for an eyebrow slot.
 * @param {string} content 'season' (falls back to the garment) | 'season-only' (empty without a season)
 *        | 'garment' | 'garment-season' | 'front' | 'back'
 * @param {KeepsakeContent} data
 */
export function eyebrowText(content, data) {
  switch (content) {
    case 'season':
      return data.season ?? data.garmentName;
    case 'season-only':
      return data.season ?? '';
    case 'garment':
      return data.garmentName;
    case 'garment-season':
      return data.season ? `${data.garmentName} · ${data.season}` : data.garmentName;
    case 'front':
      return 'Front';
    case 'back':
      return 'Back';
    default:
      return '';
  }
}
