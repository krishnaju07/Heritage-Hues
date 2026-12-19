/*
 * SVG upload sanitiser (ARCHITECTURE §10.2). Parses with DOMParser, keeps an
 * allowlist of drawing elements in the SVG namespace, strips scripting,
 * animation, embedded documents, event handlers, external references and
 * dangerous CSS, normalises the root size and re-serialises. Paint colours are
 * canonicalised and collected for recolouring.
 */
import { CAPS } from '@/constants';
import { AppError } from '@/utils';
import { createColorCollector, PAINT_PROPERTIES } from './svgColors.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const XMLNS_NS = 'http://www.w3.org/2000/xmlns/';

/** Never kept, whatever their namespace (listed explicitly so intent is reviewable). */
export const FORBIDDEN_ELEMENTS = new Set([
  'script', 'foreignobject', 'iframe', 'object', 'embed', 'animate', 'animatemotion', 'animatetransform',
  'animatecolor', 'set', 'image', 'feimage', 'filter', 'handler', 'listener', 'discard', 'audio', 'video',
  'canvas', 'link', 'meta', 'base', 'frame', 'frameset', 'applet', 'form', 'input', 'button', 'textarea',
]);

/** Drawing elements kept (SVG namespace only, compared lower-case). */
const ALLOWED_ELEMENTS = new Set([
  'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline',
  'polygon', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'mask', 'pattern', 'marker', 'style', 'text',
  'tspan', 'textpath',
]);

/** Containers removed but whose children are kept. */
const UNWRAP_ELEMENTS = new Set(['a', 'switch']);

const MAX_ELEMENTS = 20000;
const MAX_USES = 500;
const MAX_SIDE = CAPS.uploadMaxSide;

const ELEMENT = 1;
const TEXT_NODES = new Set([3, 4]);

const tooComplex = () => new AppError('upload/svg-too-complex', 'This SVG is too detailed to use. Simplify it and try again.');

/** Opening tags counted without parsing, so oversized documents are refused cheaply. */
function countOpeningTags(markup) {
  let count = 0;
  for (let i = markup.indexOf('<'); i !== -1; i = markup.indexOf('<', i + 1)) {
    const next = markup.charCodeAt(i + 1);
    if ((next >= 65 && next <= 90) || (next >= 97 && next <= 122)) count += 1;
  }
  return count;
}

const unsafe = (detail) =>
  new AppError('upload/svg-unsafe', `This SVG contains ${detail} and cannot be used. Export it again as a plain SVG.`);

const FRAGMENT_REF = /^#[A-Za-z_][\w.:-]{0,200}$/;
const URL_FUNCTION = /url\s*\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;

/** True when the text contains a url(…) that does not point at a local #fragment. */
export function hasExternalUrl(text) {
  if (!/url\s*\(/i.test(text)) return false;
  let safe = true;
  const rest = text.replace(URL_FUNCTION, (_m, _q, target) => {
    if (!FRAGMENT_REF.test(target.trim())) safe = false;
    return '';
  });
  return !safe || /url\s*\(/i.test(rest);
}

const stripCssComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');

/** CSS that can fetch, script or escape its way past the checks. */
export function isUnsafeCss(css) {
  const text = stripCssComments(css);
  if (/[\\<]/.test(text)) return true;
  if (/@import|@font-face|@namespace|expression\s*\(|javascript:|vbscript:|behaviou?r\s*:|-moz-binding/i.test(text)) return true;
  return hasExternalUrl(text);
}

/** Lower-cased value without whitespace or control characters ("java\tscript:" → "javascript:"). */
const compact = (value) =>
  [...value]
    .filter((ch) => ch.charCodeAt(0) > 0x20)
    .join('')
    .toLowerCase();

/** Strip or rewrite every attribute of one kept element. */
function sanitizeAttributes(element, colors) {
  for (const attr of [...element.attributes]) {
    const local = attr.localName.toLowerCase();
    const ns = attr.namespaceURI;
    const value = attr.value;
    const drop = () => element.removeAttributeNode(attr);
    if (ns === XMLNS_NS) {
      if (attr.name !== 'xmlns' && attr.name !== 'xmlns:xlink') drop();
    } else if (ns && ns !== XLINK_NS && ns !== XML_NS) {
      drop();
    } else if (ns === XML_NS) {
      if (local !== 'space') drop();
    } else if (local.startsWith('on')) {
      drop();
    } else if (local === 'href') {
      if (!FRAGMENT_REF.test(value.trim())) drop();
    } else if (ns === XLINK_NS) {
      drop();
    } else if (value.includes(':') && /javascript:|vbscript:|data:/.test(compact(value))) {
      drop();
    } else if (local === 'style') {
      if (isUnsafeCss(value)) drop();
      else attr.value = colors.css(stripCssComments(value));
    } else if (hasExternalUrl(value)) {
      drop();
    } else if (PAINT_PROPERTIES.includes(local)) {
      attr.value = colors.attribute(value);
    }
  }
}

/** Keep a <style> element only when its CSS is safe; rewrite its colours. */
function sanitizeStyleElement(element, colors) {
  const css = element.textContent ?? '';
  if (element.children.length > 0 || isUnsafeCss(css)) return false;
  for (const attr of [...element.attributes]) {
    if (!(attr.name === 'type' && attr.value === 'text/css')) element.removeAttributeNode(attr);
  }
  element.textContent = colors.css(stripCssComments(css));
  return true;
}

function classify(node) {
  if (node.namespaceURI !== SVG_NS) return 'remove';
  const name = node.localName.toLowerCase();
  if (FORBIDDEN_ELEMENTS.has(name)) return 'remove';
  if (UNWRAP_ELEMENTS.has(name)) return 'unwrap';
  return ALLOWED_ELEMENTS.has(name) ? 'keep' : 'remove';
}

/** Iterative walk (no recursion, so deep nesting cannot overflow the stack). */
function sanitizeTree(root, colors) {
  sanitizeAttributes(root, colors);
  const stack = [root];
  let count = 1;
  while (stack.length) {
    const parent = stack.pop();
    let node = parent.firstChild;
    while (node) {
      let next = node.nextSibling;
      if (node.nodeType !== ELEMENT) {
        if (!TEXT_NODES.has(node.nodeType)) parent.removeChild(node);
      } else {
        const decision = classify(node);
        if (decision === 'unwrap') {
          next = node.firstChild ?? next;
          while (node.firstChild) parent.insertBefore(node.firstChild, node);
          parent.removeChild(node);
        } else if (decision === 'remove') {
          parent.removeChild(node);
        } else if (node.localName === 'style') {
          if (!sanitizeStyleElement(node, colors)) parent.removeChild(node);
        } else {
          count += 1;
          if (count > MAX_ELEMENTS) throw tooComplex();
          sanitizeAttributes(node, colors);
          stack.push(node);
        }
      }
      node = next;
    }
  }
}

/** Refuse <use> chains (a use pointing at content that itself contains a use): exponential expansion. */
function assertUseIsShallow(root) {
  const uses = [...root.getElementsByTagNameNS(SVG_NS, 'use')];
  if (uses.length > MAX_USES) throw tooComplex();
  if (!uses.length) return;
  const byId = new Map();
  for (const el of root.getElementsByTagNameNS(SVG_NS, '*')) if (el.hasAttribute('id')) byId.set(el.getAttribute('id'), el);
  for (const use of uses) {
    const href = use.getAttribute('href') ?? use.getAttributeNS(XLINK_NS, 'href');
    const target = href ? byId.get(href.slice(1)) : null;
    if (target && (target.localName === 'use' || target.getElementsByTagNameNS(SVG_NS, 'use').length > 0)) {
      throw new AppError('upload/svg-too-complex', 'This SVG repeats nested symbols too deeply to use safely.');
    }
  }
}

const UNIT_PX = { '': 1, px: 1, pt: 4 / 3, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };

function parseLength(value) {
  const match = /^\s*(\d*\.?\d+(?:e[+-]?\d+)?)\s*(px|pt|pc|mm|cm|in)?\s*$/i.exec(value ?? '');
  if (!match) return null;
  const px = Number(match[1]) * UNIT_PX[(match[2] ?? '').toLowerCase()];
  return Number.isFinite(px) && px > 0 ? px : null;
}

function parseViewBox(value) {
  const parts = (value ?? '').trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || !parts.every(Number.isFinite) || parts[2] <= 0 || parts[3] <= 0) return null;
  return { width: parts[2], height: parts[3] };
}

const round3 = (n) => Math.max(0.001, Math.round(n * 1000) / 1000);

/** Normalise the root viewport: viewBox always present, numeric width/height ≤ MAX_SIDE. */
function normalizeRootSize(root) {
  const viewBox = parseViewBox(root.getAttribute('viewBox'));
  const w = parseLength(root.getAttribute('width'));
  const h = parseLength(root.getAttribute('height'));
  if (!viewBox && !(w && h)) {
    throw new AppError('upload/svg-no-size', 'This SVG has no size. Give it a viewBox or a width and height, then try again.');
  }
  const width = w && h ? w : viewBox.width;
  const height = w && h ? h : viewBox.height;
  if (!viewBox) root.setAttribute('viewBox', `0 0 ${round3(width)} ${round3(height)}`);
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const size = { width: round3(width * scale), height: round3(height * scale) };
  root.setAttribute('width', String(size.width));
  root.setAttribute('height', String(size.height));
  return size;
}

function parse(markup) {
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') {
    throw new AppError('upload/unsupported-browser', 'This browser cannot read SVG files. Try a current version of Chrome, Safari, Firefox or Edge.');
  }
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.localName === 'parsererror' || doc.getElementsByTagName('parsererror').length > 0) {
    throw new AppError('upload/svg-invalid', 'This SVG file is not valid and could not be read.');
  }
  if (root.localName !== 'svg' || root.namespaceURI !== SVG_NS) {
    throw new AppError('upload/svg-invalid', 'This file is not a standalone SVG image.');
  }
  return root;
}

/**
 * Sanitise SVG markup.
 * @param {string} markup
 * @returns {{ svg: string, width: number, height: number, colors: string[] }}
 * @throws {AppError} upload/svg-invalid | upload/svg-unsafe | upload/svg-too-complex | upload/svg-no-size | upload/too-large
 */
export function sanitizeSvg(markup) {
  if (typeof markup !== 'string' || !markup.trim()) throw new AppError('upload/svg-invalid', 'This SVG file is empty.');
  if (markup.length > CAPS.uploadBytes) throw new AppError('upload/too-large', 'This SVG is larger than 10 MB.');
  if (/<!ENTITY/i.test(markup)) throw unsafe('entity declarations');
  if (/<!DOCTYPE[^>]*\[/i.test(markup)) throw unsafe('an inline document type');
  if (countOpeningTags(markup) > MAX_ELEMENTS + 1) throw tooComplex();
  const root = parse(markup);
  const colors = createColorCollector();
  sanitizeTree(root, colors);
  assertUseIsShallow(root);
  const size = normalizeRootSize(root);
  const svg = new XMLSerializer().serializeToString(root);
  if (!svg.startsWith('<svg')) throw new AppError('upload/svg-invalid', 'This SVG file could not be prepared.');
  return { svg, ...size, colors: colors.colors() };
}
