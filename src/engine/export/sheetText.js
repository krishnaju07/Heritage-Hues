/*
 * Canvas typography for editorial sheets: Playfair Display for the voice of
 * the lookbook, Inter for small interface-like labels (DESIGN_SYSTEM.md).
 */
import { reportError } from '@/utils/errors.js';

export const SERIF = '"Playfair Display Variable", "Playfair Display", Georgia, "Times New Roman", serif';
export const SANS = '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

const FACES = [
  '400 20px "Playfair Display Variable"',
  '600 30px "Playfair Display Variable"',
  '700 20px "Playfair Display Variable"',
  'italic 400 30px "Playfair Display Variable"',
  '400 14px "Inter Variable"',
  '600 14px "Inter Variable"',
];

/**
 * Wait until the editorial faces are ready for canvas text.
 * @returns {Promise<boolean>} true when every face loaded (otherwise fallbacks are used)
 */
export async function loadSheetFonts() {
  const fonts = typeof document !== 'undefined' ? document.fonts : globalThis.fonts;
  if (!fonts || typeof fonts.load !== 'function') return false;
  const results = await Promise.allSettled(FACES.map((face) => fonts.load(face)));
  let ready = true;
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      ready = false;
      reportError(result.reason, `presentation: font ${FACES[index]} failed to load`);
    } else if (result.value.length === 0) ready = false;
  });
  return ready;
}

/** Set ctx.font from parts. */
export function setFont(ctx, { family = SERIF, size, weight = 400, style = 'normal' }) {
  ctx.font = `${style === 'italic' ? 'italic ' : ''}${weight} ${size}px ${family}`;
}

/**
 * Greedy word wrap to a width (long words are kept whole).
 * @returns {string[]}
 */
export function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  for (const paragraph of String(text ?? '').split(/\n+/)) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
  }
  return lines;
}

/**
 * Draw wrapped text from a top y; the last allowed line ends with an ellipsis when cut.
 * @returns {number} y below the block
 */
export function drawTextBlock(ctx, text, { x, y, maxWidth, lineHeight, maxLines = Infinity, align = 'left' }) {
  let lines = wrapLines(ctx, text, maxWidth);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.replace(/[\s,.;:–—-]+$/, '')}…`;
  }
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  lines.forEach((line, index) => ctx.fillText(line, x, y + lineHeight * (index + 0.78)));
  return y + lineHeight * lines.length;
}

/** Height a wrapped block would take. */
export function measureTextBlock(ctx, text, { maxWidth, lineHeight, maxLines = Infinity }) {
  return Math.min(maxLines, wrapLines(ctx, text, maxWidth).length) * lineHeight;
}

/**
 * Letter-spaced single line (small caps eyebrows). Uses ctx.letterSpacing where supported.
 * @param {number} tracking em fraction, e.g. 0.16
 */
export function drawTracked(ctx, text, x, y, { tracking = 0.16, align = 'left', size }) {
  const value = String(text ?? '');
  const spacing = tracking * size;
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) {
    ctx.save();
    ctx.letterSpacing = `${spacing}px`;
    ctx.textAlign = align;
    // letterSpacing adds trailing space after the last glyph; pull right-aligned text back by it.
    ctx.fillText(value, align === 'right' ? x + spacing : x, y);
    ctx.restore();
    return;
  }
  const widths = [...value].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, value.length - 1);
  let cursor = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  ctx.textAlign = 'left';
  [...value].forEach((ch, index) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[index] + spacing;
  });
}

/** Join list-or-string fields with the lookbook's middle dot. */
export function joinList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(' · ');
  return typeof value === 'string' ? value : '';
}
