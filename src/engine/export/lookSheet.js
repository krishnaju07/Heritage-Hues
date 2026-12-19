/*
 * Look sheet layout (1920 × 1080 sheet units), after the lookbook pages of
 * "Where Ajrakh Meets Kalamkari": a full-height plate on the left with the
 * look number, title and description over it; on the right a wide panel with
 * the FABRIC and DETAILS blocks beside the back view, the season in gold small
 * caps, then a detail crop and the print swatch with its palette chips.
 */
import { mix, readableInk, toRgba } from '@/engine/color';
import { drawPlacedRender, paintPlate } from './plates.js';
import { drawTextBlock, drawTracked, joinList, measureTextBlock, SANS, SERIF, setFont } from './sheetText.js';

export const SHEET_SIZE = Object.freeze({ width: 1920, height: 1080 });
export const SHEET_COLORS = Object.freeze({ paper: '#fdfbf7', ink: '#211c1a', muted: '#5b524b', gold: '#b8924a' });
export const LOOK_LAYOUT = Object.freeze({
  plate: Object.freeze({ x: 46, y: 0, w: 848, h: 1080 }),
  text: Object.freeze({ x: 76, y: 42, w: 336 }),
  top: Object.freeze({ x: 1038, y: 48, w: 846, h: 452 }),
  seasonBaseline: 550,
  detail: Object.freeze({ x: 1038, y: 588, w: 410, h: 492 }),
  swatch: Object.freeze({ x: 1474, y: 588, w: 410, h: 492 }),
});

const TITLE = { size: 29, lineHeight: 36, weight: 600 };
const BODY = { size: 18.5, lineHeight: 27, weight: 400 };

/** Upper-case look heading: "LOOK 01 — THE PINK CAPE". */
export function lookHeading(meta) {
  const number = String(meta.number ?? '').trim();
  const title = String(meta.title ?? '').trim();
  return [number ? `LOOK ${number}` : '', title].filter(Boolean).join(' — ').toUpperCase();
}

/** Height of the title + description block (sheet units). */
export function measureLookText(ctx, meta) {
  const { w } = LOOK_LAYOUT.text;
  setFont(ctx, { family: SERIF, ...TITLE });
  const title = measureTextBlock(ctx, lookHeading(meta), { maxWidth: w + 60, lineHeight: TITLE.lineHeight, maxLines: 2 });
  setFont(ctx, { family: SERIF, ...BODY });
  const body = meta.description ? measureTextBlock(ctx, meta.description, { maxWidth: w, lineHeight: BODY.lineHeight, maxLines: 11 }) + 16 : 0;
  return title + body;
}

function clipRect(ctx, rect) {
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
}

function drawPlateText(ctx, meta, color) {
  const { x, y, w } = LOOK_LAYOUT.text;
  ctx.fillStyle = color;
  setFont(ctx, { family: SERIF, ...TITLE });
  const below = drawTextBlock(ctx, lookHeading(meta), { x, y, maxWidth: w + 60, lineHeight: TITLE.lineHeight, maxLines: 2 });
  if (!meta.description) return;
  setFont(ctx, { family: SERIF, ...BODY });
  drawTextBlock(ctx, meta.description, { x, y: below + 16, maxWidth: w, lineHeight: BODY.lineHeight, maxLines: 11 });
}

function drawSpecBlock(ctx, label, text, { x, y, color }) {
  ctx.fillStyle = color;
  setFont(ctx, { family: SERIF, size: 19, weight: 700 });
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 19);
  setFont(ctx, { family: SERIF, size: 18, weight: 400 });
  return drawTextBlock(ctx, text, { x, y: y + 26, maxWidth: 330, lineHeight: 25, maxLines: 4 });
}

/**
 * Small tracked caption; over imagery (`chip`) it sits on a quiet paper chip so it stays legible on
 * any print.
 */
export function drawCaption(ctx, text, x, y, color, align = 'left', { chip = null } = {}) {
  setFont(ctx, { family: SANS, size: 11, weight: 600 });
  if (chip) {
    const width = ctx.measureText(text).width + text.length * 11 * 0.18 + 16;
    const left = align === 'right' ? x - width + 8 : x - 8;
    ctx.fillStyle = toRgba(chip, 0.86) ?? chip;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(left, y - 15, width, 22, 4);
    else ctx.rect(left, y - 15, width, 22);
    ctx.fill();
  }
  ctx.fillStyle = color;
  drawTracked(ctx, text, x, y, { tracking: 0.18, size: 11, align });
}

function drawTopPanel(ctx, parts, panelColor) {
  const { top } = LOOK_LAYOUT;
  const ink = readableInk(panelColor);
  ctx.save();
  clipRect(ctx, top);
  paintPlate(ctx, top, panelColor);
  if (parts.back) drawPlacedRender(ctx, parts.back.render, parts.back.placement);
  ctx.restore();
  const fabric = joinList(parts.meta.fabric);
  const details = joinList(parts.meta.details);
  if (fabric) drawSpecBlock(ctx, 'FABRIC', fabric, { x: top.x + 20, y: top.y + 22, color: ink });
  if (details) {
    setFont(ctx, { family: SERIF, size: 18, weight: 400 });
    const height = measureTextBlock(ctx, details, { maxWidth: 330, lineHeight: 25, maxLines: 4 });
    drawSpecBlock(ctx, 'DETAILS', details, { x: top.x + 20, y: top.y + top.h - 30 - height, color: ink });
  }
  if (parts.back) drawCaption(ctx, 'BACK VIEW', top.x + top.w - 20, top.y + top.h - 20, SHEET_COLORS.muted, 'right', { chip: SHEET_COLORS.paper });
}

function drawDetailPanel(ctx, parts, plateColor) {
  const { detail } = LOOK_LAYOUT;
  ctx.save();
  clipRect(ctx, detail);
  paintPlate(ctx, detail, plateColor);
  if (parts.detail) {
    const { render, crop } = parts.detail;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(render, crop.sx, crop.sy, crop.sw, crop.sh, detail.x, detail.y, detail.w, detail.h);
  }
  ctx.restore();
  drawCaption(ctx, 'DETAIL', detail.x + 18, detail.y + detail.h - 20, SHEET_COLORS.muted, 'left', { chip: SHEET_COLORS.paper });
}

function coverFit(ctx, image, rect) {
  const scale = Math.max(rect.w / image.width, rect.h / image.height);
  const sw = rect.w / scale;
  const sh = rect.h / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, rect.x, rect.y, rect.w, rect.h);
}

function drawSwatchPanel(ctx, parts) {
  const { swatch } = LOOK_LAYOUT;
  const area = { x: swatch.x, y: swatch.y, w: swatch.w, h: swatch.h - 118 };
  ctx.save();
  clipRect(ctx, area);
  ctx.fillStyle = parts.swatch?.color ?? SHEET_COLORS.muted;
  ctx.fillRect(area.x, area.y, area.w, area.h);
  if (parts.swatch?.canvas) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    coverFit(ctx, parts.swatch.canvas, area);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(33, 28, 26, 0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(area.x + 0.5, area.y + 0.5, area.w - 1, area.h - 1);

  const captionY = area.y + area.h + 30;
  drawCaption(ctx, parts.swatch?.label ?? 'PRINT', area.x, captionY, SHEET_COLORS.muted);
  if (parts.swatch?.name) {
    ctx.fillStyle = SHEET_COLORS.ink;
    setFont(ctx, { family: SERIF, size: 18, weight: 400 });
    drawTextBlock(ctx, parts.swatch.name, { x: area.x, y: captionY + 6, maxWidth: area.w, lineHeight: 24, maxLines: 1 });
  }
  const chips = (parts.palette ?? []).slice(0, 9);
  const size = 34;
  const gap = 8;
  chips.forEach((color, index) => {
    const x = area.x + index * (size + gap);
    const y = swatch.y + swatch.h - size - 4;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = 'rgba(33, 28, 26, 0.16)';
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  });
}

/**
 * Draw a complete look sheet. ctx is scaled to sheet units by the caller.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ meta: object, plateColor: string, front?: { render: object, placement: object },
 *   back?: { render: object, placement: object }, detail?: { render: object, crop: object },
 *   swatch?: { canvas?: object, color?: string, label?: string, name?: string }, palette?: string[] }} parts
 */
export function drawLookSheet(ctx, parts) {
  const { plate } = LOOK_LAYOUT;
  ctx.fillStyle = SHEET_COLORS.paper;
  ctx.fillRect(0, 0, SHEET_SIZE.width, SHEET_SIZE.height);

  ctx.save();
  clipRect(ctx, plate);
  paintPlate(ctx, plate, parts.plateColor);
  if (parts.front) drawPlacedRender(ctx, parts.front.render, parts.front.placement);
  if (parts.front && !parts.front.placement.clear) {
    // The garment fills the plate: lay a soft paper veil behind the text so it stays readable.
    const height = measureLookText(ctx, parts.meta);
    ctx.fillStyle = toRgba(mix(parts.plateColor, SHEET_COLORS.paper, 0.5) ?? SHEET_COLORS.paper, 0.85);
    ctx.fillRect(plate.x, 0, LOOK_LAYOUT.text.w + 90, LOOK_LAYOUT.text.y + height + 30);
  }
  drawPlateText(ctx, parts.meta, readableInk(parts.plateColor));
  ctx.restore();

  drawTopPanel(ctx, parts, mix(parts.plateColor, '#000000', 0.04) ?? parts.plateColor);
  if (parts.meta.season) {
    ctx.fillStyle = SHEET_COLORS.gold;
    setFont(ctx, { family: SERIF, size: 20, weight: 600 });
    drawTracked(ctx, String(parts.meta.season).toUpperCase(), LOOK_LAYOUT.top.x + LOOK_LAYOUT.top.w, LOOK_LAYOUT.seasonBaseline, {
      tracking: 0.03,
      size: 20,
      align: 'right',
    });
  }
  drawDetailPanel(ctx, parts, parts.plateColor);
  drawSwatchPanel(ctx, parts);
}
