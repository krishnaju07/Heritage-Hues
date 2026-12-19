/*
 * renderKeepsake: compose a project into a keepsake format, synchronously,
 * from prepared assets. Resolution-independent: it draws at whatever size the
 * context's canvas is (preview or 300 dpi), as long as the aspect matches.
 * keepsakeSteps is the same drawing as a step generator (engine/cooperative.js):
 * one progress unit per slot, for cooperative exports.
 */
import { runSteps } from '@/engine/cooperative.js';
import { resolveKeepsakeContent, eyebrowText } from './content.js';
import { resolveKeepsakeLayout } from './layout.js';
import { createEmptyKeepsakeAssets } from './assets.js';
import { normalizeKeepsakeRequest } from './request.js';
import { hashSeed, paintGround } from './paint/ground.js';
import { paintGarmentPlate } from './paint/garment.js';
import { paintMotifAccent, paintPalette, paintPanel, paintRule, paintTasselHole } from './paint/ornament.js';
import { paintBorderBand, paintFrame, paintPrintField } from './paint/print.js';
import { paintBrandMark, paintLabelSlot, paintParagraphSlot, paintTextSlot } from './paint/text.js';

/** FABRIC / DETAILS blocks for a label slot: one of them, or both ('notes'). */
function noteBlocks(content, data) {
  const fabric = { heading: 'Fabric', body: data.fabric };
  const details = { heading: 'Details', body: data.details };
  if (content === 'notes') return [fabric, details];
  return [content === 'fabric' ? fabric : details];
}

/** One painter per slot type (assets/keepsakes/templates/_build/slots.js). */
const PAINTERS = Object.freeze({
  // Full-page concrete carries text, so it keeps its board joints but no tie holes.
  background: (ctx, slot, scene) => paintGround(ctx, slot.box, slot.ground, { seed: scene.seed, unit: scene.layout.short / 100, holes: false }),
  panel: paintPanel,
  printField: paintPrintField,
  borderBand: paintBorderBand,
  frame: paintFrame,
  garmentPlate: paintGarmentPlate,
  motifAccent: paintMotifAccent,
  palette: paintPalette,
  rule: paintRule,
  tasselHole: paintTasselHole,
  title: (ctx, slot, scene) => paintTextSlot(ctx, slot, scene.content.title),
  line: (ctx, slot, scene) => paintTextSlot(ctx, slot, scene.content.line),
  eyebrow: (ctx, slot, scene) => paintTextSlot(ctx, slot, eyebrowText(slot.content, scene.content)),
  label: (ctx, slot, scene) => paintLabelSlot(ctx, slot, noteBlocks(slot.content, scene.content)),
  description: (ctx, slot, scene) => paintParagraphSlot(ctx, slot, scene.content.description),
  brandMark: (ctx, slot, scene) => paintBrandMark(ctx, slot, { signature: scene.request.signature, tier: scene.request.tier }),
});

/** Progress label of a slot type. */
const SLOT_LABELS = Object.freeze({
  background: 'Laying the ground',
  panel: 'Laying the panel',
  printField: 'Printing the swatch',
  borderBand: 'Laying the border',
  frame: 'Framing the card',
  garmentPlate: 'Placing the garment',
  motifAccent: 'Placing the motif',
  palette: 'Mixing the palette',
  rule: 'Ruling the lines',
  tasselHole: 'Punching the tassel hole',
  brandMark: 'Adding the mark',
});

/** Slots of a resolved layout that paint (one progress unit each in keepsakeSteps). */
export function paintedSlots(layout) {
  return layout.slots.filter((slot) => PAINTERS[slot.type]);
}

/**
 * Step generator of renderKeepsake: a unit after each painted slot.
 * @returns {Generator<string, { layout: object, content: object }>}
 */
export function* keepsakeSteps(ctx, params) {
  const request = normalizeKeepsakeRequest(params);
  const assets = params.assets ?? createEmptyKeepsakeAssets(request);
  const { width, height } = ctx.canvas;
  const layout = resolveKeepsakeLayout(request.format, request.template, {
    width,
    height,
    tier: request.tier,
    options: request.options,
    signed: Boolean(request.signature),
  });
  const content = resolveKeepsakeContent({ ...request, resolvers: assets.resolvers });
  const scene = { layout, content, request, assets, seed: hashSeed(`${request.project.id ?? ''}:${request.template.id}`) };

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, width, height);
  for (const slot of paintedSlots(layout)) {
    ctx.save();
    PAINTERS[slot.type](ctx, slot, scene);
    ctx.restore();
    yield SLOT_LABELS[slot.type] ?? 'Setting the type';
  }
  ctx.restore();
  return { layout, content };
}

/**
 * Draw a keepsake into a 2D context.
 * @param {CanvasRenderingContext2D} ctx  its canvas size sets the output resolution
 * @param {{ format: string|object, template: string|object, project: object, garment?: object, assets?: object,
 *           text?: { title?: string, line?: string }, tier?: 'digital'|'print', options?: object }} params
 *        assets from prepareKeepsakeAssets for the same project; without them only grounds and text are drawn
 * @returns {{ layout: object, content: object }} what was drawn (for captions and tests)
 */
export function renderKeepsake(ctx, params) {
  return runSteps(keepsakeSteps(ctx, params));
}
