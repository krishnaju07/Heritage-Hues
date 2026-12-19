/*
 * Garment plates: the engine's garment render set on a concrete or paper
 * stage with a soft contact shadow, like a lookbook photograph.
 */
import { paintGround } from './ground.js';

/** Plate view: a fixed 'front' / 'back' slot, or the person's choice. */
export const plateView = (slot, options) => (slot.view === 'front' || slot.view === 'back' ? slot.view : options.view);

/**
 * Where the garment sits in a plate box (px), given its silhouette bounds in garment units.
 * @returns {{ x: number, y: number, width: number, height: number, pxPerUnit: number }}
 */
export function placeGarment(box, bounds, padding) {
  const pad = padding * Math.min(box.width, box.height);
  const inner = { x: box.x + pad, y: box.y + pad, width: Math.max(1, box.width - 2 * pad), height: Math.max(1, box.height - 2 * pad) };
  const pxPerUnit = Math.min(inner.width / bounds.width, inner.height / bounds.height);
  const width = bounds.width * pxPerUnit;
  const height = bounds.height * pxPerUnit;
  return { x: inner.x + (inner.width - width) / 2, y: inner.y + (inner.height - height) / 2, width, height, pxPerUnit };
}

function paintContactShadow(ctx, place) {
  const cx = place.x + place.width / 2;
  const cy = place.y + place.height * 0.985;
  const rx = place.width * 0.42;
  const ry = Math.max(2, place.height * 0.028);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(30, 22, 16, 0.32)');
  g.addColorStop(0.6, 'rgba(30, 22, 16, 0.12)');
  g.addColorStop(1, 'rgba(30, 22, 16, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Garment render on its stage, contained in the slot box. */
export function paintGarmentPlate(ctx, slot, scene) {
  const { box } = slot;
  const unit = scene.layout.short / 100;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  if (slot.ground && slot.ground !== 'none') paintGround(ctx, box, slot.ground, { seed: scene.seed + slot.index * 31, unit });
  const render = scene.assets.getGarmentRender(plateView(slot, scene.request.options));
  if (render) {
    const place = placeGarment(box, render.bounds, slot.padding ?? 0.06);
    if (slot.shadow !== false) paintContactShadow(ctx, place);
    const { canvas, bounds, scale } = render;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, bounds.x * scale, bounds.y * scale, bounds.width * scale, bounds.height * scale, place.x, place.y, place.width, place.height);
  }
  ctx.restore();
}
