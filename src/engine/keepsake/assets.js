/*
 * prepareKeepsakeAssets: decode everything a keepsake draws (print and border
 * motifs at their on-card pixel sizes, garment view assets, the signature
 * motif, fonts) so renderKeepsake can run synchronously. The returned bag also
 * memoises the expensive derived canvases (garment renders, border strips), so
 * re-rendering after a text edit is cheap. `prerenderGarments(scheduler)` builds
 * the garment renders cooperatively first (exports, previews), so the heavy part
 * of a keepsake never blocks the page.
 *
 * Designs can outlive their uploads: a print, border layer or signature motif
 * whose source no longer exists is skipped quietly and the rest still draws.
 */
import { ARTBOARD } from '@/constants';
import { renderBorderStrip } from '@/engine/border';
import { createCanvas } from '@/engine/canvas.js';
import { releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { countRenderSteps, getSilhouetteBounds, loadSourceImageOrNull, prepareGarmentAssets, renderGarment, renderGarmentAsync } from '@/engine/garment';
import { createResolvers, getSourceAspect, peekSourceImage, sourceKey } from '@/engine/motif';
import { AppError } from '@/utils';
import { resolveKeepsakeContent } from './content.js';
import { ensureKeepsakeFonts } from './fonts.js';
import { getKeepsakeCanvasSize, resolveKeepsakeLayout } from './layout.js';
import { placeGarment, plateView } from './paint/garment.js';
import { printPixelsPerUnit } from './paint/print.js';
import { normalizeKeepsakeRequest } from './request.js';

const MAX_GARMENT_SCALE = 4;
const MIN_GARMENT_SCALE = 0.1;
/** Silhouette margin kept around the garment so outlines and soft edges are not cut. */
const GARMENT_MARGIN = 0.05;

const visible = (layers) => (Array.isArray(layers) ? layers.filter((l) => l && l.visible !== false && l.source) : []);

/** Abort between steps with the same error the export engine uses. */
export function throwIfAborted(signal) {
  if (signal?.aborted) throw new AppError('export/aborted', 'Export cancelled.', { cause: signal.reason });
}

/** Silhouette bounds plus a small margin, clamped to the artboard (garment units). */
export function garmentFrameBounds(garment, viewId) {
  const b = getSilhouetteBounds(garment, viewId);
  const m = Math.max(b.width, b.height) * GARMENT_MARGIN;
  const x = Math.max(0, b.x - m);
  const y = Math.max(0, b.y - m);
  return { x, y, width: Math.min(ARTBOARD.width, b.x + b.width + m) - x, height: Math.min(ARTBOARD.height, b.y + b.height + m) - y };
}

const bandThickness = (slot, layout) =>
  slot.type === 'frame' ? slot.width * layout.short : slot.orientation === 'vertical' ? slot.box.width : slot.box.height;

/** Long side in px of a source drawn `height` px tall (wide motifs need more pixels). */
function longSideFor(source, height, resolvers) {
  const aspect = getSourceAspect(source, resolvers);
  return Math.ceil(height * (Number.isFinite(aspect) && aspect > 1 ? aspect : 1));
}

/**
 * What a layout needs decoded, and at which sizes. Pure apart from silhouette and aspect lookups.
 * @returns {{ prints: Map<string, object>, borders: Map<string, object>, garments: Map<string, number>, motifPx: number }}
 */
export function planKeepsakeAssets(layout, content, request, resolvers = createResolvers()) {
  const prints = new Map();
  const borders = new Map();
  const garments = new Map();
  let motifPx = 0;
  const want = (map, layer, pixelSize) => {
    const key = sourceKey(layer.source, layer.colors ?? {});
    const prev = map.get(key);
    if (!prev || prev.pixelSize < pixelSize) map.set(key, { source: layer.source, colors: layer.colors ?? {}, pixelSize });
  };
  for (const slot of layout.slots) {
    if (slot.type === 'printField' && content.region) {
      const ppu = printPixelsPerUnit(layout, request.format, slot.density);
      for (const layer of visible(content.region.prints)) want(prints, layer, Math.ceil((layer.size || 72) * ppu));
    } else if ((slot.type === 'borderBand' || slot.type === 'frame') && content.border) {
      const thickness = bandThickness(slot, layout);
      for (const layer of visible(content.border.layers)) {
        const height = layer.mode === 'strip' ? thickness : thickness * (layer.size || 0.7);
        want(borders, layer, longSideFor(layer.source, height, resolvers));
      }
    } else if (slot.type === 'garmentPlate') {
      const view = plateView(slot, request.options);
      const place = placeGarment(slot.box, garmentFrameBounds(request.garment, view), slot.padding ?? 0.06);
      const scale = Math.min(MAX_GARMENT_SCALE, Math.max(MIN_GARMENT_SCALE, place.pxPerUnit));
      garments.set(view, Math.max(garments.get(view) ?? 0, scale));
    } else if (slot.type === 'motifAccent') {
      motifPx = Math.max(motifPx, Math.ceil(Math.max(slot.box.width, slot.box.height)));
    }
  }
  return { prints, borders, garments, motifPx };
}

async function loadAll(entries, resolvers) {
  const out = new Map();
  await Promise.all(
    [...entries].map(async ([key, entry]) => {
      const image = await loadSourceImageOrNull(entry.source, entry.colors, entry.pixelSize, resolvers, 'keepsake');
      if (image) out.set(key, image);
    }),
  );
  return out;
}

/**
 * The asset bag painters read from. Methods return null when something is
 * missing so a render never throws halfway through a canvas.
 */
function createAssetBag({ request, resolvers, prints, borders, garments, motif }) {
  const strips = new WeakMap();
  const renders = new Map();
  const imageOf = (map, layer, pixelSize) =>
    map.get(sourceKey(layer.source, layer.colors ?? {})) ?? peekSourceImage(layer.source, layer.colors ?? {}, pixelSize);
  const renderOptions = (view, entry) => ({
    project: request.project,
    garment: request.garment,
    viewId: view,
    scale: entry.scale,
    assets: entry.assets,
    transparent: true,
  });
  const store = (view, entry, canvas) => {
    renders.set(view, { canvas, scale: entry.scale, bounds: garmentFrameBounds(request.garment, view) });
    return renders.get(view);
  };

  return {
    request,
    resolvers,
    motif,
    getPrintImage: (layer, pixelSize) => imageOf(prints, layer, pixelSize),
    getBorderStrip(style, { lengthPx, thicknessPx }) {
      if (!style || !(style.width > 0) || thicknessPx <= 0 || lengthPx <= 0) return null;
      const key = `${Math.round(lengthPx)}x${Math.round(thicknessPx)}`;
      if (!strips.has(style)) strips.set(style, new Map());
      const sized = strips.get(style);
      if (!sized.has(key)) {
        const scale = thicknessPx / style.width;
        const getImage = (layer, pixelSize) => imageOf(borders, layer, pixelSize);
        sized.set(key, renderBorderStrip(style, { length: lengthPx / scale, scale, getImage }));
      }
      return sized.get(key);
    },
    getGarmentRender(view) {
      const entry = garments.get(view);
      if (!entry) return null;
      if (!renders.has(view)) {
        const canvas = createCanvas(ARTBOARD.width * entry.scale, ARTBOARD.height * entry.scale);
        renderGarment(canvas.getContext('2d'), renderOptions(view, entry));
        store(view, entry, canvas);
      }
      return renders.get(view);
    },
    /** Progress units prerenderGarments reports (one garment render per plate view). */
    countGarmentSteps() {
      let units = 0;
      for (const view of garments.keys()) if (!renders.has(view)) units += countRenderSteps(request.project, request.garment, view);
      return units;
    },
    /**
     * Render every garment plate cooperatively (same pixels as getGarmentRender, which then hits the memo).
     * @param {import('@/engine/cooperative.js').Scheduler} scheduler
     */
    async prerenderGarments(scheduler) {
      for (const [view, entry] of garments) {
        if (renders.has(view)) continue;
        const canvas = createCanvas(ARTBOARD.width * entry.scale, ARTBOARD.height * entry.scale);
        await renderGarmentAsync(canvas.getContext('2d'), renderOptions(view, entry), { scheduler });
        store(view, entry, canvas);
      }
    },
    /** Free the memoised garment renders (a one-off export is done with them). */
    release() {
      for (const { canvas } of renders.values()) releaseCanvas(canvas);
      renders.clear();
    },
  };
}

/** An empty bag: renders grounds, text and plain swatches only (used before assets are ready). */
export function createEmptyKeepsakeAssets(request) {
  return createAssetBag({ request, resolvers: createResolvers(), prints: new Map(), borders: new Map(), garments: new Map(), motif: null });
}

/**
 * Decode everything a keepsake needs at a canvas width.
 * @param {import('./request.js').KeepsakeRequest} request
 * @param {{ resolvers?: object, width?: number, signal?: AbortSignal }} [options]
 *        width = canvas px (defaults to the tier's full size)
 * @returns {Promise<object>} asset bag for renderKeepsake
 */
export async function prepareKeepsakeAssets(request, { resolvers, width, signal } = {}) {
  const req = normalizeKeepsakeRequest(request);
  const res = resolvers ?? createResolvers();
  const size = getKeepsakeCanvasSize(req.format, req.tier, width);
  const layout = resolveKeepsakeLayout(req.format, req.template, { ...size, tier: req.tier, options: req.options, signed: Boolean(req.signature) });
  const content = resolveKeepsakeContent({ ...req, resolvers: res });
  await ensureKeepsakeFonts();
  throwIfAborted(signal);

  const plan = planKeepsakeAssets(layout, content, req, res);
  const garmentJobs = [...plan.garments].map(async ([view, scale]) => {
    const assets = await prepareGarmentAssets(req.project, req.garment, view, { scale, resolvers: res });
    return [view, { scale, assets }];
  });
  const [prints, borders, garments, motif] = await Promise.all([
    loadAll(plan.prints, res),
    loadAll(plan.borders, res),
    Promise.all(garmentJobs).then((entries) => new Map(entries)),
    content.motif && plan.motifPx > 0 ? loadSourceImageOrNull(content.motif.source, content.motif.colors, plan.motifPx, res, 'keepsake motif') : null,
  ]);
  throwIfAborted(signal);
  return createAssetBag({ request: req, resolvers: res, prints, borders, garments, motif });
}
