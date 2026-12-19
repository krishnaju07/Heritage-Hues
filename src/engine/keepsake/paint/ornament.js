/*
 * Small crafted details: ivory plaques with gold hairlines, rules with a
 * lozenge, colour chips, the tassel eyelet and the motif roundel.
 */
import { getKeepsakeGround } from '@/assets/keepsakes';
import { createCanvas } from '@/engine/canvas.js';
import { paintGround } from './ground.js';

const ground = (id) => getKeepsakeGround(id) ?? getKeepsakeGround('paper');
/** Hairline: 0.18 mm, never thinner than one device pixel. */
export const hairline = (pxPerMm) => Math.max(1, 0.18 * pxPerMm);

/** Soft contact shadow under a card-like box. */
export function paintDropShadow(ctx, box, unit, strength = 1) {
  ctx.save();
  ctx.shadowColor = `rgba(33, 24, 18, ${0.28 * strength})`;
  ctx.shadowBlur = unit * 2.6;
  ctx.shadowOffsetY = unit * 0.9;
  ctx.fillStyle = 'rgba(33, 24, 18, 1)';
  ctx.fillRect(box.x + unit * 0.4, box.y + unit * 0.4, box.width - unit * 0.8, box.height - unit * 0.8);
  ctx.restore();
}

function strokeRect(ctx, box, inset, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(box.x + inset, box.y + inset, box.width - inset * 2, box.height - inset * 2);
}

/** Ivory (or chosen-ground) plaque with an optional inset double gold hairline. */
export function paintPanel(ctx, slot, scene) {
  const { box } = slot;
  const unit = scene.layout.short / 100;
  if (slot.shadow) paintDropShadow(ctx, box, unit, 0.8);
  paintGround(ctx, box, slot.ground, { seed: scene.seed + slot.index, unit, formwork: false });
  if (!slot.rule) return;
  const g = ground(slot.ground);
  const inset = slot.rule * scene.layout.short;
  const line = hairline(scene.layout.pxPerMm);
  strokeRect(ctx, box, inset, line, g.rule);
  strokeRect(ctx, box, inset + line * 3.2, line * 0.7, g.rule);
}

/** Horizontal or vertical hairline; `ornament` breaks it with a small lozenge. */
export function paintRule(ctx, slot, scene) {
  const { box } = slot;
  const g = ground(slot.tone);
  const color = g[slot.color] ?? g.rule;
  const width = hairline(scene.layout.pxPerMm);
  const horizontal = box.width >= box.height;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  const diamond = slot.ornament ? Math.max(width * 4, (horizontal ? box.height : box.width) * 0.9, scene.layout.pxPerMm * 1.4) : 0;
  const gap = diamond ? diamond * 0.9 : 0;
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(box.x, cy);
    ctx.lineTo(cx - gap, cy);
    ctx.moveTo(cx + gap, cy);
    ctx.lineTo(box.x + box.width, cy);
  } else {
    ctx.moveTo(cx, box.y);
    ctx.lineTo(cx, cy - gap);
    ctx.moveTo(cx, cy + gap);
    ctx.lineTo(cx, box.y + box.height);
  }
  ctx.stroke();
  if (!diamond) return;
  const r = diamond / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.62, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.62, cy);
  ctx.closePath();
  ctx.fill();
}

/**
 * Tassel hole: an ivory reinforcement disc with a gold ring and a fine punch
 * guide, so the hole can be punched cleanly after printing.
 */
export function paintTasselHole(ctx, slot, scene) {
  const { box } = slot;
  const r = Math.min(box.width, box.height) / 2;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const g = ground('paper');
  const line = hairline(scene.layout.pxPerMm);
  ctx.save();
  ctx.shadowColor = 'rgba(33, 24, 18, 0.25)';
  ctx.shadowBlur = r * 0.35;
  ctx.shadowOffsetY = r * 0.08;
  ctx.fillStyle = g.base;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = g.gold;
  ctx.lineWidth = line * 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r - line * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(33, 28, 26, 0.55)';
  ctx.lineWidth = line;
  ctx.setLineDash([line * 2.2, line * 2.2]);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Colour story chips (squares or circles), one hairline-edged chip per colour. */
export function paintPalette(ctx, slot, scene) {
  const colors = scene.content.palette.slice(0, slot.max ?? 6);
  if (colors.length === 0) return;
  const { box } = slot;
  const g = ground(slot.tone);
  const size = Math.min(box.height, box.width / (colors.length * 1.4));
  const gap = size * 0.4;
  const total = colors.length * size + (colors.length - 1) * gap;
  let x = box.x;
  if (slot.align === 'center') x = box.x + (box.width - total) / 2;
  else if (slot.align === 'right') x = box.x + box.width - total;
  const y = box.y + (box.height - size) / 2;
  ctx.lineWidth = hairline(scene.layout.pxPerMm);
  ctx.strokeStyle = g.chipEdge;
  colors.forEach((color, i) => {
    const cx = x + i * (size + gap);
    ctx.fillStyle = color;
    ctx.beginPath();
    if (slot.shape === 'circle') ctx.arc(cx + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    else ctx.rect(cx, y, size, size);
    ctx.fill();
    ctx.stroke();
  });
}

const stamps = new WeakMap();

/**
 * The motif as a gold stamp: its tones multiplied into gold, its own alpha
 * kept, so internal detail survives and it reads on any ground (a motif
 * recoloured for dark cloth would vanish on ivory otherwise).
 */
export function goldStamp(image, gold) {
  const byColor = stamps.get(image) ?? new Map();
  if (byColor.has(gold)) return byColor.get(gold);
  const w = Math.max(1, Math.round(image.width || 1));
  const h = Math.max(1, Math.round(image.height || 1));
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, w, h);
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(image, 0, 0, w, h);
  byColor.set(gold, canvas);
  stamps.set(image, byColor);
  return canvas;
}

function drawContained(ctx, image, box, fill = 1) {
  const iw = image.width || 1;
  const ih = image.height || 1;
  const s = Math.min((box.width * fill) / iw, (box.height * fill) / ih);
  const w = iw * s;
  const h = ih * s;
  ctx.drawImage(image, box.x + (box.width - w) / 2, box.y + (box.height - h) / 2, w, h);
}

/**
 * The signature motif, contained in its box; frame 'circle' sets it in an
 * ivory roundel with a double gold ring (a museum detail loupe).
 */
export function paintMotifAccent(ctx, slot, scene) {
  const image = scene.assets.motif ?? null;
  const { box } = slot;
  if (slot.frame !== 'circle') {
    if (image) drawContained(ctx, goldStamp(image, ground(slot.tone).gold), box);
    return;
  }
  const g = ground(slot.tone);
  const d = Math.min(box.width, box.height);
  const circle = { x: box.x + (box.width - d) / 2, y: box.y + (box.height - d) / 2, width: d, height: d };
  const cx = circle.x + d / 2;
  const cy = circle.y + d / 2;
  const line = hairline(scene.layout.pxPerMm);
  const unit = scene.layout.short / 100;
  ctx.save();
  ctx.shadowColor = 'rgba(33, 24, 18, 0.22)';
  ctx.shadowBlur = unit * 1.6;
  ctx.shadowOffsetY = unit * 0.5;
  ctx.fillStyle = scene.content.region?.color ?? g.base;
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2 - line, 0, Math.PI * 2);
  ctx.clip();
  if (image) drawContained(ctx, image, circle, 0.66);
  ctx.restore();
  ctx.strokeStyle = g.gold;
  ctx.lineWidth = line * 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2 - line * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = line * 0.7;
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2 - line * 4, 0, Math.PI * 2);
  ctx.stroke();
}
