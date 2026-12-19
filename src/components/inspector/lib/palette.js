/*
 * Colour story application: maps a palette (PALETTES story or the project's
 * own swatches) onto a garment so the result reads as designed rather than
 * random. The lead colour dyes the body and sleeves, drapes take the second
 * colour, trims take the strongest contrast, and motif slots are ranked by
 * contrast against the cloth they sit on so prints stay legible.
 */
/** @typedef {(a: string, b: string) => number} ContrastFn  WCAG-style ratio, >= 1 */

/**
 * @typedef {object} ColorStoryPlan
 * @property {string[]} palette
 * @property {Array<{ regionId: string, color: string, prints: Array<{ layerId: string, colors: Record<string, string> }> }>} regions
 * @property {Array<{ slotId: string, background: string|null, lineColors: { outer: string, inner: string }, layers: Array<{ layerId: string, colors: Record<string, string> }> }>} borders
 */

/**
 * Lower-cased, de-duplicated colours in their original order.
 * @param {string[]} colors
 * @param {number} [cap]
 */
export function uniqueColors(colors, cap = Infinity) {
  const seen = new Set();
  const out = [];
  for (const color of colors ?? []) {
    if (typeof color !== 'string') continue;
    const key = color.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
    if (out.length >= cap) break;
  }
  return out;
}

/**
 * Candidates ordered from the strongest to the weakest contrast against `base`
 * (ties keep palette order, so the story's own hierarchy breaks them).
 * @param {string} base
 * @param {string[]} candidates
 * @param {ContrastFn} contrast
 */
export function rankByContrast(base, candidates, contrast) {
  return candidates
    .map((color, index) => ({ color, index, ratio: contrast(base, color) }))
    .sort((a, b) => b.ratio - a.ratio || a.index - b.index)
    .map((entry) => entry.color);
}

/**
 * Slot colours for motif layer `index` sitting on `ground`: ink is the most
 * legible colour, the fill slots take the next ones, rotated per layer so two
 * prints in one region do not come out identical.
 * @param {string} ground
 * @param {string[]} colors
 * @param {number} index
 * @param {ContrastFn} contrast
 * @returns {Record<string, string>}
 */
export function slotColorsFor(ground, colors, index, contrast) {
  const others = colors.filter((c) => c !== ground);
  const pool = others.length > 0 ? others : colors;
  const ranked = rankByContrast(ground, pool, contrast);
  const ink = ranked[0];
  const fills = ranked.length > 1 ? ranked.slice(1) : ranked;
  const pick = (n) => fills[(n + index) % fills.length];
  return { primary: pick(0), secondary: pick(1), accent: pick(2), ink };
}

const GROUP_ROLE = { body: 'lead', sleeves: 'lead', drape: 'second', trims: 'trim' };

/**
 * Plan how a colour story recolours the garment. Returns null when the story
 * has fewer than two distinct colours (nothing sensible to map).
 * @param {{ garment: { regions: Array<{ id: string, group: string }>, borders: Array<{ id: string }> },
 *           project: { regions: Record<string, any>, borders: Record<string, any> },
 *           colors: string[], contrast: ContrastFn, cap?: number }} input
 * @returns {ColorStoryPlan | null}
 */
export function planColorStory({ garment, project, colors, contrast, cap }) {
  const palette = uniqueColors(colors, cap);
  if (palette.length < 2 || !garment) return null;
  const [lead, second] = palette;
  const trim = rankByContrast(lead, palette.slice(1), contrast)[0];
  const roleColor = { lead, second, trim };

  const regions = garment.regions.map((meta) => {
    const color = roleColor[GROUP_ROLE[meta.group] ?? 'lead'];
    const prints = (project.regions?.[meta.id]?.prints ?? []).map((layer, index) => ({
      layerId: layer.id,
      colors: slotColorsFor(color, palette, index, contrast),
    }));
    return { regionId: meta.id, color, prints };
  });

  const borders = garment.borders.map((meta) => {
    const style = project.borders?.[meta.id];
    const background = style?.background == null ? null : trim;
    const ground = background ?? lead;
    const lineRank = rankByContrast(ground, palette.filter((c) => c !== ground), contrast);
    const outer = lineRank[0] ?? trim;
    const inner = lineRank[1] ?? outer;
    const layers = (style?.layers ?? []).map((layer, index) => ({
      layerId: layer.id,
      colors: slotColorsFor(ground, palette, index, contrast),
    }));
    return { slotId: meta.id, background, lineColors: { outer, inner }, layers };
  });

  return { palette, regions, borders };
}
