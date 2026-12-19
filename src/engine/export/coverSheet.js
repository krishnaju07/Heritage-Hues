/*
 * Collection cover sheet (1920 × 1080 sheet units): the collection title in
 * Playfair Display with an italic second beat, subtitle, a gold rule, the
 * introduction and credits on ivory paper, beside plates of the first looks.
 */
import { readableInk } from '@/engine/color';
import { drawPlacedRender, paintPlate } from './plates.js';
import { SHEET_COLORS, SHEET_SIZE } from './lookSheet.js';
import { drawTextBlock, drawTracked, SANS, SERIF, setFont, wrapLines } from './sheetText.js';

/** Plate rectangles for one, two or three looks. */
export function coverPlates(count) {
  const top = 56;
  const h = SHEET_SIZE.height - top * 2;
  if (count <= 0) return [];
  if (count === 1) return [{ x: 1010, y: top, w: 854, h }];
  if (count === 2) return [{ x: 1010, y: top, w: 417, h }, { x: 1447, y: top, w: 417, h }];
  const half = (h - 20) / 2;
  return [
    { x: 1010, y: top, w: 480, h },
    { x: 1510, y: top, w: 354, h: half },
    { x: 1510, y: top + half + 20, w: 354, h: half },
  ];
}

function drawTitle(ctx, title, { x, y, maxWidth }) {
  const size = 86;
  const lineHeight = 90;
  setFont(ctx, { family: SERIF, size, weight: 500 });
  const lines = wrapLines(ctx, title, maxWidth).slice(0, 3);
  ctx.fillStyle = SHEET_COLORS.ink;
  ctx.textAlign = 'left';
  lines.forEach((line, index) => {
    const italic = lines.length > 1 && index === lines.length - 1;
    setFont(ctx, { family: SERIF, size, weight: italic ? 400 : 500, style: italic ? 'italic' : 'normal' });
    ctx.fillText(line, x, y + lineHeight * (index + 0.8));
  });
  return y + lineHeight * lines.length;
}

/**
 * Draw the cover. ctx is scaled to sheet units by the caller.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ collection: object, lookCount: number, plates: Array<{ render: object, placement: object, color: string, caption: string }>,
 *   seasonLabel?: string }} parts
 */
export function drawCoverSheet(ctx, { collection, lookCount, plates, seasonLabel }) {
  ctx.fillStyle = SHEET_COLORS.paper;
  ctx.fillRect(0, 0, SHEET_SIZE.width, SHEET_SIZE.height);
  const x = 120;
  const maxWidth = 780;

  ctx.fillStyle = SHEET_COLORS.gold;
  setFont(ctx, { family: SANS, size: 15, weight: 600 });
  const looks = `${lookCount} ${lookCount === 1 ? 'LOOK' : 'LOOKS'}`;
  drawTracked(ctx, ['COLLECTION', looks, seasonLabel?.toUpperCase()].filter(Boolean).join('  ·  '), x, 150, { tracking: 0.22, size: 15 });

  let y = drawTitle(ctx, collection.name || 'Untitled collection', { x, y: 186, maxWidth });
  if (collection.subtitle) {
    ctx.fillStyle = SHEET_COLORS.muted;
    setFont(ctx, { family: SERIF, size: 30, weight: 400, style: 'italic' });
    y = drawTextBlock(ctx, collection.subtitle, { x, y: y + 14, maxWidth, lineHeight: 40, maxLines: 2 });
  }
  ctx.fillStyle = SHEET_COLORS.gold;
  ctx.fillRect(x, y + 34, 96, 2);
  y += 72;

  const intro = collection.intro || collection.description;
  if (intro) {
    ctx.fillStyle = SHEET_COLORS.ink;
    setFont(ctx, { family: SERIF, size: 21, weight: 400 });
    drawTextBlock(ctx, intro, { x, y, maxWidth: 640, lineHeight: 33, maxLines: Math.max(3, Math.floor((900 - y) / 33)) });
  }

  ctx.fillStyle = SHEET_COLORS.muted;
  setFont(ctx, { family: SANS, size: 13, weight: 600 });
  if (collection.designer) drawTracked(ctx, `DESIGNED BY ${collection.designer.toUpperCase()}`, x, 960, { tracking: 0.2, size: 13 });
  setFont(ctx, { family: SANS, size: 13, weight: 500 });
  drawTracked(ctx, 'HERITAGE HUES  ·  NILAYA CREATIVE', x, 990, { tracking: 0.2, size: 13 });

  const rects = coverPlates(plates.length);
  plates.forEach((plate, index) => {
    const rect = rects[index];
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    paintPlate(ctx, rect, plate.color);
    drawPlacedRender(ctx, plate.render, plate.placement);
    ctx.restore();
    if (plate.caption) {
      ctx.fillStyle = readableInk(plate.color);
      setFont(ctx, { family: SANS, size: 11, weight: 600 });
      drawTracked(ctx, plate.caption, rect.x + 18, rect.y + rect.h - 20, { tracking: 0.18, size: 11 });
    }
  });
}
