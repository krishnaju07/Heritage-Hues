/*
 * Colour discovery and replacement in (already sanitised) SVG markup: fill,
 * stroke, stop-color, flood-color, lighting-color and color, both as
 * attributes and as CSS declarations (style attributes and <style> blocks).
 *
 * Paint that is never written down is found too. A shape with no fill on it
 * or on any ancestor (attribute, style attribute or a matching <style> rule)
 * is painted the SVG initial fill, black; so is currentColor with no `color`
 * anywhere above it. That implicit black is reported as '#000000' and
 * recolouring '#000000' reaches it, by giving the root <svg> the new fill /
 * color for everything to inherit (masks keep their black, so they still mask).
 * Fills inherited from groups need nothing special: the group's own value is
 * found and replaced, and its children follow.
 */
import { COLOR_SLOTS } from '@/constants';
import { parseColor, toHex } from '../color/index.js';
import { createLruCache } from '../geometry/index.js';

const PROPS = 'fill|stroke|stop-color|flood-color|lighting-color|color';
const ATTRIBUTE = new RegExp(`(?<=\\s)(${PROPS})(\\s*=\\s*)(["'])(.*?)\\3`, 'gi');
const DECLARATION = new RegExp(`(?<=[\\s;{"'])(${PROPS})(\\s*:\\s*)([^;}"'<>!]+?)(?=\\s*(?:!important)?\\s*[;}"'])`, 'gi');

/** The SVG initial value of `fill` and of `color` (what an unpainted shape shows). */
export const IMPLICIT_BLACK = '#000000';

/** Elements that paint with their (inherited) fill. `line` has no area, so its fill never shows. */
const FILLED = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'text', 'tspan', 'textPath']);
const STROKED = new Set([...FILLED, 'line']);
/** Subtrees that do not paint colour: clip paths are geometry, masks are luminance (left alone). */
const NO_COLOUR = new Set(['clipPath', 'mask', 'metadata', 'title', 'desc', 'style', 'script']);

/** Hex for a paint value that is a real colour; null for none / currentColor / url(…) / transparent. */
function paintHex(value) {
  const c = parseColor(value);
  if (!c || c.a === 0) return null;
  return toHex(value);
}

function normalizeMap(colorMap) {
  const map = new Map();
  if (!colorMap || typeof colorMap !== 'object') return map;
  for (const [from, to] of Object.entries(colorMap)) {
    const key = toHex(from);
    const value = toHex(to);
    if (key && value) map.set(key, value);
  }
  return map;
}

/** `prop: value` pairs of a CSS declaration block (lower-case property names). */
function declarations(text) {
  const out = new Map();
  for (const part of String(text ?? '').split(';')) {
    const colon = part.indexOf(':');
    if (colon <= 0) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).replace(/!important/i, '').trim();
    if (prop && value) out.set(prop, value);
  }
  return out;
}

/** Flat rules of every <style> element: [{ selector, fill?, color? }] (at-rule wrappers are ignored). */
function styleRules(root) {
  const rules = [];
  for (const style of root.getElementsByTagName('style')) {
    const css = String(style.textContent ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const decl = declarations(match[2]);
      if (!decl.has('fill') && !decl.has('stroke') && !decl.has('color')) continue;
      for (const selector of match[1].split(',')) {
        const s = selector.trim();
        if (s && !s.startsWith('@')) rules.push({ selector: s, fill: decl.get('fill'), stroke: decl.get('stroke'), color: decl.get('color') });
      }
    }
  }
  return rules;
}

/** The value an element itself specifies for a property (style attribute > <style> rule > attribute), or null. */
function specified(element, prop, rules) {
  const inline = declarations(element.getAttribute('style')).get(prop);
  if (inline) return inline;
  let fromRule = null;
  for (const rule of rules) {
    if (!rule[prop]) continue;
    try {
      if (element.matches(rule.selector)) fromRule = rule[prop];
    } catch {
      // A selector the DOM cannot parse matches nothing.
    }
  }
  if (fromRule) return fromRule;
  const attribute = element.getAttribute(prop);
  return attribute && attribute.trim() ? attribute.trim() : null;
}

const isUnset = (value) => !value || /^(inherit|unset)$/i.test(value);
const isCurrentColor = (value) => typeof value === 'string' && /^currentcolor$/i.test(value.trim());

function parseSvg(markup) {
  if (typeof DOMParser !== 'function') return null;
  try {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.localName !== 'svg' || doc.getElementsByTagName('parsererror').length > 0) return null;
    return root;
  } catch {
    return null;
  }
}

const implicitCache = createLruCache(48);

/**
 * Which paints of the markup fall back to the implicit black.
 * @param {string} svgMarkup
 * @returns {{ fill: boolean, color: boolean }} fill: some shape has no fill anywhere above it;
 *   color: some fill / stroke is currentColor with no `color` anywhere above it
 */
export function findImplicitPaints(svgMarkup) {
  if (typeof svgMarkup !== 'string' || !svgMarkup.includes('<')) return { fill: false, color: false };
  const hit = implicitCache.get(svgMarkup);
  if (hit) return hit;
  const result = { fill: false, color: false };
  const root = parseSvg(svgMarkup);
  if (root) {
    const rules = styleRules(root);
    const visit = (element, inherited) => {
      const name = element.localName;
      if (NO_COLOUR.has(name)) return;
      const ownFill = specified(element, 'fill', rules);
      const ownStroke = specified(element, 'stroke', rules);
      const ownColor = specified(element, 'color', rules);
      // fill, stroke and color all inherit.
      const state = {
        fill: isUnset(ownFill) ? inherited.fill : ownFill,
        stroke: isUnset(ownStroke) ? inherited.stroke : ownStroke,
        color: isUnset(ownColor) ? inherited.color : ownColor,
      };
      if (FILLED.has(name)) {
        if (!state.fill) result.fill = true;
        else if (isCurrentColor(state.fill) && !state.color) result.color = true;
      }
      if (STROKED.has(name) && isCurrentColor(state.stroke) && !state.color) result.color = true;
      for (const child of element.children) visit(child, state);
    };
    visit(root, { fill: null, stroke: null, color: null });
  }
  implicitCache.set(svgMarkup, result);
  return result;
}

/** Set (or overwrite) an attribute on the first tag of `name` in the markup. */
function setTagAttribute(markup, tagPattern, attribute, value) {
  return markup.replace(tagPattern, (tag) => {
    const existing = new RegExp(`(\\s${attribute}\\s*=\\s*)(["']).*?\\2`, 'i');
    if (existing.test(tag)) return tag.replace(existing, `$1"${value}"`);
    return tag.replace(/^<([\w:-]+)/, `<$1 ${attribute}="${value}"`);
  });
}

/** Give the root the recoloured implicit black, and keep masks black so they still mask. */
function recolorImplicit(markup, implicit, target) {
  let out = markup;
  if (implicit.fill) out = setTagAttribute(out, /<svg\b[^>]*>/i, 'fill', target);
  if (implicit.color) out = setTagAttribute(out, /<svg\b[^>]*>/i, 'color', target);
  return out.replace(/<mask\b[^>]*>/gi, (tag) => {
    let next = tag;
    if (implicit.fill && !/\sfill\s*=/.test(next)) next = next.replace(/^<mask/i, `<mask fill="${IMPLICIT_BLACK}"`);
    if (implicit.color && !/\scolor\s*=/.test(next)) next = next.replace(/^<mask/i, `<mask color="${IMPLICIT_BLACK}"`);
    return next;
  });
}

/**
 * Replace colours in SVG markup.
 * @param {string} svgMarkup sanitised SVG (services/uploads)
 * @param {Record<string, string>} colorMap original colour → replacement (any CSS colour syntax);
 *   a '#000000' key also recolours implicit black (unpainted shapes, currentColor without a color)
 * @returns {string}
 */
export function recolorSvg(svgMarkup, colorMap) {
  if (typeof svgMarkup !== 'string') return '';
  const map = normalizeMap(colorMap);
  if (map.size === 0) return svgMarkup;
  const swap = (value) => {
    const hex = paintHex(value.trim());
    return hex && map.has(hex) ? map.get(hex) : value;
  };
  const implicit = map.has(IMPLICIT_BLACK) ? findImplicitPaints(svgMarkup) : null;
  const explicit = svgMarkup
    .replace(ATTRIBUTE, (_, prop, eq, quote, value) => `${prop}${eq}${quote}${swap(value)}${quote}`)
    .replace(DECLARATION, (_, prop, colon, value) => `${prop}${colon}${swap(value)}`);
  return implicit && (implicit.fill || implicit.color) ? recolorImplicit(explicit, implicit, map.get(IMPLICIT_BLACK)) : explicit;
}

/**
 * Distinct colours used by the markup, lower-case hex, in order of first appearance; the implicit
 * black of unpainted shapes comes last when nothing explicit is black already.
 * @param {string} svgMarkup
 * @returns {string[]}
 */
export function extractSvgColors(svgMarkup) {
  if (typeof svgMarkup !== 'string') return [];
  const found = [];
  const seen = new Set();
  const collect = (value) => {
    const hex = paintHex(value.trim());
    if (hex && !seen.has(hex)) {
      seen.add(hex);
      found.push(hex);
    }
  };
  // Attributes and declarations are scanned in document order so the result order is stable.
  const hits = [];
  for (const m of svgMarkup.matchAll(ATTRIBUTE)) hits.push([m.index, m[4]]);
  for (const m of svgMarkup.matchAll(DECLARATION)) hits.push([m.index, m[3]]);
  hits.sort((a, b) => a[0] - b[0]).forEach(([, value]) => collect(value));
  const implicit = findImplicitPaints(svgMarkup);
  if ((implicit.fill || implicit.color) && !seen.has(IMPLICIT_BLACK)) found.push(IMPLICIT_BLACK);
  return found;
}

/**
 * Recolour map for a vector upload: the asset's first four colours map to the slots in
 * COLOR_SLOTS order (primary, secondary, accent, ink). Hex keys in `colors` are also honoured,
 * so a full colour map can be passed when an upload has more than four colours.
 *
 * @param {{ colors?: string[] }} asset
 * @param {Partial<Record<string, string>>} [colors]
 * @returns {Record<string, string>}
 */
export function vectorColorMap(asset, colors) {
  const map = {};
  if (!colors || typeof colors !== 'object') return map;
  const assetColors = Array.isArray(asset?.colors) ? asset.colors : [];
  COLOR_SLOTS.forEach((slot, index) => {
    const from = toHex(assetColors[index]);
    const to = toHex(colors[slot]);
    if (from && to) map[from] = to;
  });
  for (const [key, value] of Object.entries(colors)) {
    if (key.startsWith('#') && toHex(key) && toHex(value)) map[toHex(key)] = toHex(value);
  }
  return map;
}
