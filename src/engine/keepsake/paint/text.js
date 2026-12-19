/*
 * Canvas typography for keepsakes: Playfair Display for titles and notes,
 * Inter for small caps. Text is fitted (shrunk a little, then wrapped, then
 * ellipsised) so a long name never runs off the card.
 */
import { getKeepsakeGround } from '@/assets/keepsakes';
import { BRAND } from '@/config/brand.js';
import { measureSignature, paintSignatureLine } from '@/engine/export/signature.js';

export const KEEPSAKE_FONTS = Object.freeze({
  serif: '"Playfair Display Variable", "Playfair Display", Georgia, serif',
  sans: '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
});

const ELLIPSIS = '…';
const NBSP = '\u00a0';
/** Never end a cut line on a separator: "Leather ·…" becomes "Leather…". */
const TRAILING_SEPARATORS = /[\s·—–|,;:]+$/u;
const MIN_FIT = 0.62;
/** A single long word may shrink a title further rather than be cut. */
const MIN_WORD_FIT = 0.45;

/** CSS font shorthand for a style at a pixel size. */
export function fontString({ font = 'serif', weight = 400, italic = false }, px) {
  return `${italic ? 'italic ' : ''}${weight} ${Math.max(1, px).toFixed(2)}px ${KEEPSAKE_FONTS[font] ?? KEEPSAKE_FONTS.serif}`;
}

const supportsTracking = (ctx) => 'letterSpacing' in ctx;

/** Set font and tracking; returns the tracking in px that measureLine must add by hand (0 when native). */
export function applyFont(ctx, style, px) {
  ctx.font = fontString(style, px);
  const tracking = (style.tracking ?? 0) * px;
  if (supportsTracking(ctx)) {
    ctx.letterSpacing = `${tracking.toFixed(2)}px`;
    return { tracking, manual: false };
  }
  return { tracking, manual: tracking !== 0 };
}

/** Advance width of a line, without the trailing tracking after the last glyph. */
export function measureLine(ctx, text, font) {
  const width = ctx.measureText(text).width;
  const glyphs = [...text].length;
  if (font.manual) return width + font.tracking * Math.max(0, glyphs - 1);
  return width - (glyphs > 0 ? font.tracking : 0);
}

function drawLine(ctx, text, x, y, font) {
  if (!font.manual) {
    ctx.fillText(text, x, y);
    return;
  }
  let cursor = x;
  for (const glyph of text) {
    ctx.fillText(glyph, cursor, y);
    cursor += ctx.measureText(glyph).width + font.tracking;
  }
}

/** Trim a line until it fits with an ellipsis. */
function ellipsise(ctx, text, maxWidth, font) {
  const clean = (value) => value.replace(TRAILING_SEPARATORS, '');
  let out = clean(text);
  while (out.length > 1 && measureLine(ctx, `${out}${ELLIPSIS}`, font) > maxWidth) out = clean(out.slice(0, -1));
  return `${out}${ELLIPSIS}`;
}

/**
 * Greedy word wrap. Words longer than a line are cut with an ellipsis
 * (`cut`); the last line is ellipsised when the text needs more than maxLines
 * (`overflow`).
 * @returns {{ lines: string[], overflow: boolean, cut: boolean }}
 */
export function wrapText(ctx, text, maxWidth, maxLines, font) {
  // Separators (" · ") travel with the word before them, so no line starts with one.
  const words = String(text)
    .replace(/\s+([·—–|])\s+/g, `${NBSP}$1 `)
    .split(/[ \t\n\r]+/)
    .filter(Boolean)
    .map((word) => word.replaceAll(NBSP, ' '));
  const lines = [];
  let current = '';
  let overflow = false;
  let cut = false;
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (measureLine(ctx, candidate, font) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    if (measureLine(ctx, word, font) <= maxWidth) current = word;
    else {
      current = ellipsise(ctx, word, maxWidth, font);
      cut = true;
    }
    if (lines.length >= maxLines) {
      overflow = true;
      break;
    }
  }
  if (!overflow && current) lines.push(current);
  if (lines.length > maxLines) {
    overflow = true;
    lines.length = maxLines;
  }
  if (overflow && lines.length) lines[lines.length - 1] = ellipsise(ctx, lines[lines.length - 1], maxWidth, font);
  return { lines, overflow, cut };
}

const transformCase = (text, style) => (style.case === 'upper' ? text.toLocaleUpperCase('en') : text);

/** Rotated slots lay text out in a local box whose width runs along the text. */
function enterSlotFrame(ctx, box, rotate) {
  if (!rotate) return box;
  ctx.translate(box.x + box.width / 2, box.y + box.height / 2);
  ctx.rotate((rotate * Math.PI) / 180);
  const quarter = Math.abs(rotate) % 180 === 90;
  const width = quarter ? box.height : box.width;
  const height = quarter ? box.width : box.height;
  return { x: -width / 2, y: -height / 2, width, height };
}

/**
 * Fit text in a box: shrink toward MIN_FIT × px until it fits maxLines and the
 * box height (further, to MIN_WORD_FIT, so the longest word is never cut),
 * then wrap with an ellipsis.
 */
export function fitText(ctx, text, style, px, local, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const probe = applyFont(ctx, style, px);
  const longest = Math.max(0, ...words.map((w) => measureLine(ctx, w, probe)));
  const wordFloor = longest > local.width ? (px * local.width) / longest : px;
  const floor = Math.max(px * MIN_WORD_FIT, Math.min(px * MIN_FIT, wordFloor));
  let size = px;
  for (let step = 0; step < 16; step += 1) {
    const font = applyFont(ctx, style, size);
    const { lines, overflow, cut } = wrapText(ctx, text, local.width, maxLines, font);
    const tall = lines.length * size * (style.lineHeight ?? 1.2) > local.height * 1.02;
    if ((!overflow && !cut && !tall) || size <= floor) return { size, lines, font };
    size = Math.max(floor, size * 0.94);
  }
  const font = applyFont(ctx, style, size);
  return { size, lines: wrapText(ctx, text, local.width, maxLines, font).lines, font };
}

/** Baseline offset that centres the font's ascent + descent in a line box. */
function baselineOffset(ctx, size, lineHeight) {
  const metrics = ctx.measureText('Hg');
  const ascent = metrics.fontBoundingBoxAscent ?? size * 0.8;
  const descent = metrics.fontBoundingBoxDescent ?? size * 0.22;
  return (lineHeight - (ascent + descent)) / 2 + ascent;
}

function lineX(local, width, align) {
  if (align === 'center') return local.x + (local.width - width) / 2;
  if (align === 'right') return local.x + local.width - width;
  return local.x;
}

/**
 * Draw fitted lines in a local box.
 * @returns {number} height used
 */
function drawLines(ctx, lines, { size, font, style, local, color, top }) {
  const lineHeight = size * (style.lineHeight ?? 1.2);
  const blockHeight = lines.length * lineHeight;
  let y = top;
  if (top === undefined) {
    y = local.y;
    if (style.valign === 'middle') y = local.y + (local.height - blockHeight) / 2;
    else if (style.valign === 'bottom') y = local.y + local.height - blockHeight;
  }
  const baseline = baselineOffset(ctx, size, lineHeight);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  lines.forEach((text, i) => {
    drawLine(ctx, text, lineX(local, measureLine(ctx, text, font), style.align), y + i * lineHeight + baseline, font);
  });
  return blockHeight;
}

const groundOf = (slot) => getKeepsakeGround(slot.tone) ?? getKeepsakeGround('paper');
const colorOf = (slot, role) => groundOf(slot)[role] ?? groundOf(slot).ink;

/**
 * Title, line, eyebrow and description slots.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} slot resolved slot (box, fontPx, tone)
 * @param {string} text
 */
export function paintTextSlot(ctx, slot, text) {
  const value = transformCase(String(text ?? '').trim(), slot);
  if (!value || slot.fontPx <= 0) return;
  ctx.save();
  const local = enterSlotFrame(ctx, slot.box, slot.rotate);
  const fitted = fitText(ctx, value, slot, slot.fontPx, local, slot.maxLines ?? 1);
  drawLines(ctx, fitted.lines, { ...fitted, style: slot, local, color: colorOf(slot, slot.color) });
  ctx.restore();
}

const HEADING_STYLE = Object.freeze({ font: 'serif', weight: 600, case: 'upper', tracking: 0.08, lineHeight: 1.2 });

/**
 * One FABRIC / DETAILS block at `top` inside `local`: caps serif heading over
 * wrapped serif notes, at most `maxLines` lines and the room left.
 * @returns {number} height used (0 when nothing fits)
 */
function drawNoteBlock(ctx, slot, local, top, heading, body) {
  const headStyle = { ...HEADING_STYLE, align: slot.align };
  const headSize = slot.fontPx * 0.92;
  const lineHeight = slot.fontPx * (slot.lineHeight ?? 1.35);
  const headHeight = headSize * HEADING_STYLE.lineHeight;
  const gap = slot.fontPx * 0.25;
  const room = local.y + local.height - (top + headHeight + gap);
  const maxLines = Math.min(slot.maxLines ?? 4, Math.floor(room / lineHeight));
  if (maxLines < 1) return 0;
  const headFont = applyFont(ctx, headStyle, headSize);
  drawLines(ctx, [transformCase(heading, headStyle)], {
    size: headSize,
    font: headFont,
    style: headStyle,
    local,
    color: colorOf(slot, slot.headingColor ?? 'goldText'),
    top,
  });
  const font = applyFont(ctx, slot, slot.fontPx);
  const { lines } = wrapText(ctx, body, local.width, maxLines, font);
  const used = drawLines(ctx, lines, { size: slot.fontPx, font, style: slot, local, color: colorOf(slot, slot.color), top: top + headHeight + gap });
  return headHeight + gap + used;
}

/**
 * FABRIC / DETAILS. `blocks` are drawn one after another (a single label, or
 * the flowing 'notes' slot that sets both), skipping empty ones.
 * @param {Array<{ heading: string, body: string }>} blocks
 */
export function paintLabelSlot(ctx, slot, blocks) {
  const filled = blocks.map((b) => ({ ...b, body: String(b.body ?? '').trim() })).filter((b) => b.body);
  if (filled.length === 0 || slot.fontPx <= 0) return;
  ctx.save();
  const local = enterSlotFrame(ctx, slot.box, slot.rotate);
  let top = local.y;
  for (const block of filled) {
    const used = drawNoteBlock(ctx, slot, local, top, block.heading, block.body);
    if (used === 0) break;
    top += used + slot.fontPx * 0.9;
  }
  ctx.restore();
}

/** Body copy: wraps to as many lines as fit (capped by maxLines). */
export function paintParagraphSlot(ctx, slot, text) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!value || slot.fontPx <= 0) return;
  ctx.save();
  const local = enterSlotFrame(ctx, slot.box, slot.rotate);
  const lineHeight = slot.fontPx * (slot.lineHeight ?? 1.45);
  const maxLines = Math.max(1, Math.min(slot.maxLines ?? 6, Math.floor(local.height / lineHeight)));
  const font = applyFont(ctx, slot, slot.fontPx);
  const { lines } = wrapText(ctx, value, local.width, maxLines, font);
  drawLines(ctx, lines, { size: slot.fontPx, font, style: { ...slot, valign: 'top' }, local, color: colorOf(slot, slot.color) });
  ctx.restore();
}

/**
 * The digital-tier lockup: "Heritage Hues · NILAYA CREATIVE" (inline) or the
 * two names stacked. Scales down to fit its box.
 */
/** Width of the inline lockup ("Heritage Hues • NILAYA CREATIVE") at a size, as paintLockup lays it out. */
function inlineLockupWidth(ctx, slot, px) {
  ctx.save();
  const product = measureLine(ctx, BRAND.product, applyFont(ctx, { font: 'serif', weight: 500, tracking: 0 }, px * 1.3));
  const umbrella = measureLine(ctx, BRAND.umbrella.toLocaleUpperCase('en'), applyFont(ctx, { font: 'sans', weight: 600, tracking: slot.tracking ?? 0.2 }, px));
  ctx.restore();
  return product + umbrella + px * 0.9 * 2 + px * 0.3;
}

/**
 * The brand slot. With a signature (downloads), the closing line is set in Playfair italic beside the
 * lockup (one line when the slot is wide enough, above it otherwise); print keepsakes, which carry no
 * lockup, get the signature line alone. Without a signature the slot is exactly the lockup.
 * @param {{ signature?: { text: string, mark: object|null } | null, tier?: 'digital'|'print' }} [extras]
 */
export function paintBrandMark(ctx, slot, { signature = null, tier = 'digital' } = {}) {
  if (!signature) {
    paintLockup(ctx, slot);
    return;
  }
  if (slot.fontPx <= 0) return;
  const ground = groundOf(slot);
  const style = { ink: ground.ink, markColors: { frame: ground.ink } };
  const { box } = slot;
  const align = slot.align ?? 'left';
  const base = slot.fontPx;
  ctx.save();
  ctx.globalAlpha = 0.92;
  if (tier === 'print') {
    const px = Math.min(base * 1.15, box.height / 1.4);
    paintSignatureLine(ctx, signature, box, { ...style, px, markSize: px * 1.2, align });
    ctx.restore();
    return;
  }
  if (slot.layout === 'stacked') {
    const top = { x: box.x, y: box.y, width: box.width, height: box.height * 0.3 };
    const rest = { x: box.x, y: box.y + top.height, width: box.width, height: box.height - top.height };
    const px = Math.min(base * 1.05, top.height / 1.35);
    paintSignatureLine(ctx, signature, top, { ...style, px, markSize: px * 1.2, align });
    ctx.restore();
    paintLockup(ctx, { ...slot, box: rest });
    return;
  }
  const sigPx = base * 1.1;
  const sigWidth = measureSignature(ctx, signature, sigPx, sigPx * 1.2).width;
  const lockWidth = inlineLockupWidth(ctx, slot, base);
  const sep = base * 1.6;
  const total = sigWidth + sep + lockWidth;
  const twoRows = total > box.width && box.height >= base * 2.6;
  if (twoRows) {
    const top = { x: box.x, y: box.y, width: box.width, height: box.height * 0.48 };
    const rest = { x: box.x, y: box.y + top.height, width: box.width, height: box.height - top.height };
    const px = Math.min(sigPx, top.height / 1.35);
    paintSignatureLine(ctx, signature, top, { ...style, px, markSize: px * 1.2, align });
    ctx.restore();
    paintLockup(ctx, { ...slot, box: rest, fontPx: Math.min(base, rest.height / 1.45) });
    return;
  }
  // One line: the signature, a little air, then the lockup (shrunk together when the slot is narrow).
  const k = Math.min(1, box.width / total);
  const width = total * k;
  const left = align === 'right' ? box.x + box.width - width : align === 'center' ? box.x + (box.width - width) / 2 : box.x;
  const drawn = paintSignatureLine(ctx, signature, { x: left, y: box.y, width: sigWidth * k, height: box.height }, { ...style, px: sigPx * k, markSize: sigPx * k * 1.2, align: 'left' });
  ctx.restore();
  const lockBox = { x: drawn.x + drawn.width + sep * k, y: box.y, width: Math.max(1, left + width - (drawn.x + drawn.width + sep * k)) + 0.5, height: box.height };
  paintLockup(ctx, { ...slot, box: lockBox, fontPx: base * k, align: 'left' });
}

/** The Heritage Hues · NILAYA CREATIVE lockup in a slot (inline or stacked). */
function paintLockup(ctx, slot) {
  if (slot.fontPx <= 0) return;
  const ground = groundOf(slot);
  const product = BRAND.product;
  const umbrella = BRAND.umbrella.toLocaleUpperCase('en');
  const serif = { font: 'serif', weight: 500, tracking: 0 };
  const sans = { font: 'sans', weight: 600, tracking: slot.tracking ?? 0.2 };
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.textBaseline = 'alphabetic';
  const { box } = slot;
  if (slot.layout === 'stacked') {
    // Two lines: 1.45 × px × 1.15 + 0.82 × px × 1.5 ≈ 2.9 × px must fit the box height.
    let px = Math.min(slot.fontPx, box.height / 2.9);
    const widest = () => {
      const a = measureLine(ctx, product, applyFont(ctx, serif, px * 1.45));
      const b = measureLine(ctx, umbrella, applyFont(ctx, sans, px * 0.82));
      return Math.max(a, b);
    };
    while (px > 2 && widest() > box.width) px *= 0.94;
    const lines = [
      { text: product, style: serif, size: px * 1.45, color: ground.ink },
      { text: umbrella, style: sans, size: px * 0.82, color: ground.muted },
    ];
    const total = lines[0].size * 1.15 + lines[1].size * 1.5;
    let y = box.y + (box.height - total) / 2;
    for (const entry of lines) {
      const height = entry.size * (entry === lines[0] ? 1.15 : 1.5);
      const font = applyFont(ctx, entry.style, entry.size);
      const width = measureLine(ctx, entry.text, font);
      ctx.fillStyle = entry.color;
      drawLine(ctx, entry.text, lineX(box, width, slot.align), y + baselineOffset(ctx, entry.size, height), font);
      y += height;
    }
    ctx.restore();
    return;
  }
  let px = Math.min(slot.fontPx, box.height / 1.45);
  let parts;
  for (let step = 0; step < 14; step += 1) {
    const a = applyFont(ctx, serif, px * 1.3);
    const productWidth = measureLine(ctx, product, a);
    const b = applyFont(ctx, sans, px);
    const umbrellaWidth = measureLine(ctx, umbrella, b);
    const gap = px * 0.9;
    parts = { productWidth, umbrellaWidth, gap, total: productWidth + umbrellaWidth + gap * 2 + px * 0.3 };
    if (parts.total <= box.width || px < 3) break;
    px *= 0.94;
  }
  const lineHeight = Math.min(box.height, px * 1.6);
  const top = box.y + (box.height - lineHeight) / 2;
  let x = lineX(box, parts.total, slot.align);
  let font = applyFont(ctx, serif, px * 1.3);
  const baseline = top + baselineOffset(ctx, px * 1.3, lineHeight);
  ctx.fillStyle = ground.ink;
  drawLine(ctx, product, x, baseline, font);
  x += parts.productWidth + parts.gap;
  ctx.fillStyle = ground.gold;
  ctx.beginPath();
  ctx.arc(x + px * 0.15, baseline - px * 0.36, px * 0.15, 0, Math.PI * 2);
  ctx.fill();
  x += px * 0.3 + parts.gap;
  font = applyFont(ctx, sans, px);
  ctx.fillStyle = ground.muted;
  drawLine(ctx, umbrella, x, baseline, font);
  ctx.restore();
}
