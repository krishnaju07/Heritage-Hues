/*
 * Cloth on the card: the region print as a swatch, and the project's border
 * laid straight (a band) or mitred into a frame.
 */
import { getKeepsakeGround } from '@/assets/keepsakes';
import { getFabricTexture } from '@/engine/fabric';
import { paintPrintLayer } from '@/engine/pattern';
import { paintGround } from './ground.js';
import { hairline, paintDropShadow } from './ornament.js';

const NO_WARP = Object.freeze({ type: 'none' });
const visible = (layers) => (Array.isArray(layers) ? layers.filter((l) => l && l.visible !== false) : []);

/** Device px per garment unit for prints on this keepsake (same physical density on every format). */
export function printPixelsPerUnit(layout, format, density = 1) {
  const units = Math.max(40, format.printUnitsAcross * (Number.isFinite(density) && density > 0 ? density : 1));
  return layout.short / units;
}

/** Woven texture of the project's fabric, soft-light over the swatch. */
function paintWeave(ctx, box, project, ppu, seed) {
  const intensity = Number.isFinite(project.fabric?.intensity) ? project.fabric.intensity : 0.5;
  if (intensity <= 0) return;
  const tile = getFabricTexture(project.fabric?.textureId, { scale: ppu, seed });
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = Math.min(0.85, 0.25 + intensity * 0.6);
  ctx.fillStyle = pattern;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.restore();
}

/**
 * The project's main region print as a fabric swatch: base dye, every visible
 * print layer in order, then the fabric's weave.
 */
export function paintPrintField(ctx, slot, scene) {
  const { box } = slot;
  const { layout, request, content, assets } = scene;
  const unit = layout.short / 100;
  if (slot.shadow) paintDropShadow(ctx, box, unit);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  const region = content.region;
  if (!region) {
    paintGround(ctx, box, 'stone', { seed: scene.seed, unit, formwork: false });
    ctx.restore();
    return;
  }
  if (region.opacity < 1) paintGround(ctx, box, 'paper', { seed: scene.seed, unit, formwork: false });
  ctx.globalAlpha = Number.isFinite(region.opacity) ? region.opacity : 1;
  ctx.fillStyle = region.color;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.globalAlpha = 1;

  const ppu = printPixelsPerUnit(layout, request.format, slot.density);
  const bounds = { x: 0, y: 0, width: box.width / ppu, height: box.height / ppu };
  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(ppu, ppu);
  for (const layer of visible(region.prints)) {
    const image = assets.getPrintImage(layer, layer.size * ppu);
    if (image) paintPrintLayer(ctx, { layer, bounds, grain: 0, warp: NO_WARP, scale: ppu, image });
  }
  ctx.restore();
  paintWeave(ctx, box, request.project, ppu, scene.seed);
  ctx.restore();
}

/**
 * A gold double rule on the slot's ground, used where the project has no border to lay:
 * the card stays finished without inventing artwork that is not in the design.
 */
function paintPlainBand(ctx, box, horizontal, pxPerMm, groundId = 'paper') {
  const g = getKeepsakeGround(groundId) ?? getKeepsakeGround('paper');
  ctx.fillStyle = g.base;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  const line = hairline(pxPerMm);
  const thickness = horizontal ? box.height : box.width;
  const inset = thickness * 0.22;
  ctx.strokeStyle = g.rule;
  ctx.lineWidth = line;
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(box.x, box.y + inset);
    ctx.lineTo(box.x + box.width, box.y + inset);
    ctx.moveTo(box.x, box.y + box.height - inset);
    ctx.lineTo(box.x + box.width, box.y + box.height - inset);
  } else {
    ctx.moveTo(box.x + inset, box.y);
    ctx.lineTo(box.x + inset, box.y + box.height);
    ctx.moveTo(box.x + box.width - inset, box.y);
    ctx.lineTo(box.x + box.width - inset, box.y + box.height);
  }
  ctx.stroke();
}

/**
 * Move the context so a straight strip from renderBorderStrip (x along its
 * length, outer edge at the bottom, motifs upright) lands in `box` with its
 * outer edge facing `outer`.
 */
function enterStripFrame(ctx, box, outer) {
  switch (outer) {
    case 'top':
      ctx.translate(box.x + box.width, box.y + box.height);
      ctx.rotate(Math.PI);
      return { length: box.width, thickness: box.height };
    case 'left':
      ctx.translate(box.x + box.width, box.y);
      ctx.rotate(Math.PI / 2);
      return { length: box.height, thickness: box.width };
    case 'right':
      ctx.translate(box.x, box.y + box.height);
      ctx.rotate(-Math.PI / 2);
      return { length: box.height, thickness: box.width };
    default:
      ctx.translate(box.x, box.y);
      return { length: box.width, thickness: box.height };
  }
}

/** Draw the border strip into a box (already clipped by the caller when mitring). */
function drawStrip(ctx, box, outer, scene) {
  const style = scene.content.border;
  ctx.save();
  const { length, thickness } = enterStripFrame(ctx, box, outer);
  const strip = scene.assets.getBorderStrip(style, { lengthPx: length, thicknessPx: thickness });
  if (strip) ctx.drawImage(strip, 0, 0, length, thickness);
  ctx.restore();
}

/** The project's border laid straight across the card. */
export function paintBorderBand(ctx, slot, scene) {
  const { box } = slot;
  const horizontal = slot.orientation !== 'vertical';
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  if (!scene.content.border) paintPlainBand(ctx, box, horizontal, scene.layout.pxPerMm, slot.tone);
  else drawStrip(ctx, box, slot.outer ?? (horizontal ? 'bottom' : 'left'), scene);
  ctx.restore();
}

/** Clip to one mitred side of a frame and draw the strip along it. */
function paintFrameSide(ctx, polygon, sideBox, outer, scene) {
  ctx.save();
  ctx.beginPath();
  polygon.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.clip();
  if (scene.content.border) drawStrip(ctx, sideBox, outer, scene);
  else paintPlainBand(ctx, sideBox, outer === 'top' || outer === 'bottom', scene.layout.pxPerMm);
  ctx.restore();
}

/** The project's border mitred into a frame whose outer edge is the slot box. */
export function paintFrame(ctx, slot, scene) {
  const { box } = slot;
  const t = Math.max(2, slot.width * scene.layout.short);
  const x0 = box.x;
  const y0 = box.y;
  const x1 = box.x + box.width;
  const y1 = box.y + box.height;
  const sides = [
    { outer: 'top', box: { x: x0, y: y0, width: box.width, height: t }, polygon: [[x0, y0], [x1, y0], [x1 - t, y0 + t], [x0 + t, y0 + t]] },
    { outer: 'bottom', box: { x: x0, y: y1 - t, width: box.width, height: t }, polygon: [[x0, y1], [x1, y1], [x1 - t, y1 - t], [x0 + t, y1 - t]] },
    { outer: 'left', box: { x: x0, y: y0, width: t, height: box.height }, polygon: [[x0, y0], [x0 + t, y0 + t], [x0 + t, y1 - t], [x0, y1]] },
    { outer: 'right', box: { x: x1 - t, y: y0, width: t, height: box.height }, polygon: [[x1, y0], [x1 - t, y0 + t], [x1 - t, y1 - t], [x1, y1]] },
  ];
  for (const side of sides) paintFrameSide(ctx, side.polygon, side.box, side.outer, scene);
  // A fine shadow line where the frame meets the field gives it depth.
  ctx.strokeStyle = 'rgba(33, 24, 18, 0.28)';
  ctx.lineWidth = hairline(scene.layout.pxPerMm);
  ctx.strokeRect(x0 + t, y0 + t, box.width - 2 * t, box.height - 2 * t);
}
