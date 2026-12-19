/*
 * Base layer of the compositor (ARCHITECTURE §8.7): stage → cast shadow →
 * per region (array order) base colour × opacity → prints displaced by the
 * fold field → borders cut to their regions. Placed motifs are not part of
 * the base: the editor draws them as live Konva nodes above it.
 *
 * Written as a step generator (engine/cooperative.js): one progress unit per
 * region and per border band, ticks inside the heavy ones.
 */
import { displaceContextRectSteps } from '@/engine/fabric/displace.js';
import { displaceContextRect as oldDisplace } from '../fabric/displace.js';
import { acquireScratch as oldAcquire } from './scratch.js';
import { MAX_DISPLACEMENT } from '@/engine/fabric/foldMath.js';
import { releaseCanvas } from '@/engine/fabric/canvasKit.js';
import { runSteps } from '@/engine/cooperative.js';
import { getPath2D, getPathBounds } from '@/engine/geometry';
import { normalizeBorderStyle, paintBorder } from '@/engine/border';
import { isTilingRepeat, paintPrintLayer } from '@/engine/pattern';
import { borderImageGetter, getAssetImage } from '/src/engine/garment/assets.js';
import { bandBounds, borderDisplacement, viewBorderGeometry } from '/src/engine/garment/borderWarp.js';
import { getPiece, objectId, storePiece } from '/src/engine/garment/pieceCache.js';
import { borderStyleOf, SHEER_OPACITY, visiblePrints, visibleRegions } from '/src/engine/garment/projectView.js';
import { pixelRect, sharedScratchPool } from '/src/engine/garment/scratch.js';
import { rowSpans } from '/src/engine/garment/spans.js';
import { paintGarmentShadow, paintStage } from '/src/engine/garment/stage.js';

const boundsCache = new WeakMap();

/** Cached bounds of a frozen view region. */
export function regionBounds(region) {
  let bounds = boundsCache.get(region);
  if (!bounds) {
    bounds = getPathBounds(region.path);
    boundsCache.set(region, bounds);
  }
  return bounds;
}

const NO_WARP = Object.freeze({ type: 'none' });

/** Lower-case label of a garment piece or border slot for progress messages. */
function metaLabel(list, id, fallback) {
  const label = list?.find((meta) => meta?.id === id)?.label;
  return typeof label === 'string' && label ? label.toLowerCase() : fallback;
}

/** Cache key of a piece, or null when it must not be cached (missing images, export scales). */
function pieceKey(frame, kind, owner, payload, images) {
  // Large exports render once (caching would only pin memory); pieces missing an image are incomplete.
  if (!frame.cacheable || images.some((image) => !image)) return null;
  const field = frame.field ? objectId(frame.field.dx) : 0;
  const flags = `${frame.layers.base ? 1 : 0}${frame.layers.prints ? 1 : 0}`;
  return [kind, objectId(owner), frame.scale, frame.folds, field, flags, payload, images.map(objectId).join(',')].join('|');
}

/** Copy a scratch rectangle onto the main canvas, optionally clipped to a garment path. */
function compositeScratch(ctx, canvas, rect, { scale, clip = null, alpha = 1 }) {
  ctx.save();
  if (clip) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clip(clip);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(canvas, 0, 0, rect.width, rect.height, rect.x, rect.y, rect.width, rect.height);
  ctx.restore();
}

/** The scratch pool of a frame: its own for cooperative renders, the shared one otherwise. */
const scratchOf = (frame) => frame.scratch ?? sharedScratchPool;

function* regionSteps(ctx, frame, region, style) {
  const { scale, layers, width, height, field, folds, assets, sheer } = frame;
  const path = getPath2D(region.path);
  const alpha = style.opacity * (sheer ? SHEER_OPACITY : 1);
  const prints = layers.prints ? visiblePrints(style) : [];
  if (prints.length === 0) {
    if (!layers.base) return;
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = style.color;
    ctx.fill(path);
    ctx.restore();
    return;
  }
  const images = prints.map((layer) => getAssetImage(assets, layer.source, layer.colors, (Number(layer.size) || 72) * scale));
  const key = pieceKey(frame, 'region', region, JSON.stringify([style.color, prints]), images);
  let piece = getPiece(key);
  let scratch = null;
  if (!piece) {
    const bounds = regionBounds(region);
    const warp = region.warp ?? NO_WARP;
    const displace = field && folds > 0;
    // Displacement samples up to `margin` beyond the piece. Unwarped tiling prints are painted over that
    // margin too (bounds grown about their centre keep the same phase); warped and placed layouts keep
    // their true bounds and the remap clamps at the canvas edge instead.
    const unwarped = warp.type !== 'flare' && warp.type !== 'drape';
    const margin = displace && unwarped ? MAX_DISPLACEMENT * folds + 2 : 1;
    const rect = pixelRect(bounds, scale, displace && !unwarped ? 0 : margin, width, height);
    if (!rect) return;
    const grown = { x: bounds.x - margin, y: bounds.y - margin, width: bounds.width + margin * 2, height: bounds.height + margin * 2 };
    scratch = scratchOf(frame).acquire('region', rect.width, rect.height);
    const s = scratch.ctx;
    s.setTransform(scale, 0, 0, scale, -rect.x, -rect.y);
    if (layers.base) {
      s.fillStyle = style.color;
      s.fillRect(rect.x / scale, rect.y / scale, rect.width / scale, rect.height / scale);
    }
    for (const [index, layer] of prints.entries()) {
      // A print whose image is missing (an upload that no longer exists) is skipped; the rest still paint.
      if (!images[index]) continue;
      const layout = unwarped && isTilingRepeat(layer.repeat) ? grown : bounds;
      s.save();
      paintPrintLayer(s, { layer, bounds: layout, grain: region.grain ?? 0, warp, scale, image: images[index] });
      s.restore();
      yield null;
    }
    if (displace) {
      yield* displaceContextRectSteps(s, rect.width, rect.height, field, folds, {
        scale,
        originX: rect.x / scale,
        originY: rect.y / scale,
        rowSpans: rowSpans(region.path, rect, scale),
      });
    }
    piece = key ? storePiece(key, scratch.canvas, rect) : { canvas: scratch.canvas, rect };
  }
  compositeScratch(ctx, piece.canvas, piece.rect, { scale, clip: path, alpha });
  if (scratch?.oneOff) releaseCanvas(scratch.canvas);
}

/** Images paintBorder will ask for (mirrors its long-side request and aspect follow-up). */
function bandImages(style, scale, getImage) {
  const normalized = normalizeBorderStyle(style);
  const images = [];
  for (const layer of normalized.layers) {
    if (!layer.visible || layer.opacity <= 0) continue;
    const size = layer.size * normalized.width * scale;
    const first = getImage(layer, size);
    images.push(first);
    if (first && first.width / first.height > 1.05) images.push(getImage(layer, (size * first.width) / first.height) ?? first);
  }
  return images;
}

function* bandSteps(ctx, frame, entry, style, clipRegions) {
  const { scale, width, height, field, folds, assets } = frame;
  const getImage = borderImageGetter(assets);
  const clipIds = clipRegions.map((region) => objectId(region)).join(',');
  const key = pieceKey(frame, 'band', entry, `${JSON.stringify(style)}|${clipIds}`, bandImages(style, scale, getImage));
  let piece = getPiece(key);
  (globalThis.__bandLog ??= []).push({ entry: entry.id, hit: Boolean(piece), key: key && key.slice(0, 40) });
  const owned = [];
  if (!piece) {
    const geometry = viewBorderGeometry(entry, style.width);
    const bounds = bandBounds(geometry);
    const rect = bounds && pixelRect(bounds, scale, 3, width, height);
    if (!rect) return;
    const pool = globalThis.__useOldPool ? { acquire: (n, w, h) => ({ ...oldAcquire(n, w, h), oneOff: false }) } : scratchOf(frame);
    const band = pool.acquire('border', rect.width, rect.height);
    const s = band.ctx;
    globalThis.__bandLog.push({ rect, border: [band.canvas.width, band.canvas.height] });
    s.setTransform(scale, 0, 0, scale, -rect.x, -rect.y);
    paintBorder(s, { viewBorder: entry, style, scale, getImage });
    yield null;
    const warp = folds > 0 ? borderDisplacement(entry, style.width, field) : null;
    if (warp) {
      oldDisplace(s, rect.width, rect.height, warp.grid, folds, {
        scale,
        originX: rect.x / scale,
        originY: rect.y / scale,
        gridX: warp.gridX,
        gridY: warp.gridY,
      });
    }
    // Cut to the union of the band's visible clip regions (a mask unions robustly, whatever the path winding).
    const mask = pool.acquire('mask', rect.width, rect.height);
    const m = mask.ctx;
    m.setTransform(scale, 0, 0, scale, -rect.x, -rect.y);
    m.fillStyle = '#ffffff';
    for (const region of clipRegions) m.fill(getPath2D(region.path));
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = 'destination-in';
    s.drawImage(mask.canvas, 0, 0, rect.width, rect.height, 0, 0, rect.width, rect.height);
    s.globalCompositeOperation = 'source-over';
    if (mask.oneOff) releaseCanvas(mask.canvas);
    if (band.oneOff) owned.push(band.canvas);
    piece = key ? storePiece(key, band.canvas, rect) : { canvas: band.canvas, rect };
  }
  compositeScratch(ctx, piece.canvas, piece.rect, { scale });
  for (const canvas of owned) releaseCanvas(canvas);
}

/**
 * Border bands of a view that render: visible slot styles with at least one visible clip region.
 * @returns {Array<{ entry: object, style: object, clipRegions: object[] }>}
 */
export function visibleBands(project, view, regions = visibleRegions(project, view)) {
  const byId = new Map(regions.map((entry) => [entry.region.id, entry.region]));
  const bands = [];
  for (const entry of view.borders ?? []) {
    const style = borderStyleOf(project, entry.id);
    if (!style?.visible || style.opacity <= 0 || style.width <= 0) continue;
    const clipRegions = (entry.clip ?? []).map((id) => byId.get(id)).filter(Boolean);
    if (clipRegions.length > 0) bands.push({ entry, style, clipRegions });
  }
  return bands;
}

/**
 * Progress units baseLayerSteps reports for a frame-like input (see countRenderSteps).
 * @param {{ project: object, view: object, layers: Record<string, boolean> }} input
 */
export function countBaseLayerUnits({ project, view, layers }) {
  const regions = visibleRegions(project, view);
  return 1 + (layers.base || layers.prints ? regions.length : 0) + (layers.borders ? visibleBands(project, view, regions).length : 0);
}

/**
 * Step generator of paintBaseLayer: units 'Lighting the stage', one per region, one per band.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} frame  render frame from `createRenderFrame`
 */
export function* baseLayerSteps(ctx, frame) {
  const { project, view, garment, scale, layers, stageColor, coverage } = frame;
  if (layers.stage && stageColor) paintStage(ctx, stageColor, { scale });
  if (layers.shadow && project?.stage?.shadow !== false && coverage) {
    paintGarmentShadow(ctx, coverage, { scale, stageColor });
  }
  yield 'Lighting the stage';
  const regions = visibleRegions(project, view);
  if (layers.base || layers.prints) {
    for (const { region, style } of regions) {
      yield* regionSteps(ctx, frame, region, style);
      const name = metaLabel(garment?.regions, region.id, 'a piece');
      yield `${layers.prints && visiblePrints(style).length > 0 ? 'Printing' : 'Dyeing'} the ${name}`;
    }
  }
  if (!layers.borders) return;
  for (const { entry, style, clipRegions } of visibleBands(project, view, regions)) {
    yield* bandSteps(ctx, frame, entry, style, clipRegions);
    yield `Laying the ${metaLabel(garment?.borders, entry.id, 'border').replace(/ border$/, '')} border`;
  }
}

/**
 * Paint stage, shadow, regions and borders into ctx (identity transform, artboard × scale).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} frame  render frame from `createRenderFrame`
 */
export function paintBaseLayer(ctx, frame) {
  runSteps(baseLayerSteps(ctx, frame));
}
