/*
 * Base layer of the compositor (ARCHITECTURE §8.7): stage → cast shadow →
 * per region (array order) base colour × opacity → prints displaced by the
 * fold field → borders cut to their regions. Placed motifs are not part of
 * the base: the editor draws them as live Konva nodes above it.
 */
import { displaceContextRect } from '@/engine/fabric/displace.js';
import { MAX_DISPLACEMENT } from '@/engine/fabric/foldMath.js';
import { getPath2D, getPathBounds } from '@/engine/geometry';
import { normalizeBorderStyle, paintBorder } from '@/engine/border';
import { isTilingRepeat, paintPrintLayer } from '@/engine/pattern';
import { borderImageGetter, getAssetImage } from './assets.js';
import { bandBounds, borderDisplacement, getBorderGeometry } from './borderWarp.js';
import { getPiece, objectId, storePiece } from './pieceCache.js';
import { borderStyleOf, SHEER_OPACITY, visiblePrints, visibleRegions } from './projectView.js';
import { acquireScratch, pixelRect } from './scratch.js';
import { rowSpans } from './spans.js';
import { paintGarmentShadow, paintStage } from './stage.js';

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
/** Pieces are cached for interactive scales; large exports render once and would only pin memory. */
const MAX_CACHED_SCALE = 2.5;

/** Cache key of a piece, or null when it must not be cached (missing images, export scales). */
function pieceKey(frame, kind, owner, payload, images) {
  if (frame.scale > MAX_CACHED_SCALE || images.some((image) => !image)) return null;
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

function paintRegion(ctx, frame, region, style) {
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
    const { canvas, ctx: s } = acquireScratch('region', rect.width, rect.height);
    s.setTransform(scale, 0, 0, scale, -rect.x, -rect.y);
    if (layers.base) {
      s.fillStyle = style.color;
      s.fillRect(rect.x / scale, rect.y / scale, rect.width / scale, rect.height / scale);
    }
    prints.forEach((layer, index) => {
      if (!images[index]) return;
      const layout = unwarped && isTilingRepeat(layer.repeat) ? grown : bounds;
      s.save();
      paintPrintLayer(s, { layer, bounds: layout, grain: region.grain ?? 0, warp, scale, image: images[index] });
      s.restore();
    });
    if (displace) {
      displaceContextRect(s, rect.width, rect.height, field, folds, {
        scale,
        originX: rect.x / scale,
        originY: rect.y / scale,
        rowSpans: rowSpans(region.path, rect, scale),
      });
    }
    piece = key ? storePiece(key, canvas, rect) : { canvas, rect };
  }
  compositeScratch(ctx, piece.canvas, piece.rect, { scale, clip: path, alpha });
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

function paintBand(ctx, frame, entry, style, clipRegions) {
  const { scale, width, height, field, folds, assets } = frame;
  const getImage = borderImageGetter(assets);
  const clipIds = clipRegions.map((region) => objectId(region)).join(',');
  const key = pieceKey(frame, 'band', entry, `${JSON.stringify(style)}|${clipIds}`, bandImages(style, scale, getImage));
  let piece = getPiece(key);
  if (!piece) {
    const geometry = getBorderGeometry(entry, style.width);
    const bounds = bandBounds(geometry);
    const rect = bounds && pixelRect(bounds, scale, 3, width, height);
    if (!rect) return;
    const { canvas, ctx: s } = acquireScratch('border', rect.width, rect.height);
    s.setTransform(scale, 0, 0, scale, -rect.x, -rect.y);
    paintBorder(s, { viewBorder: entry, style, scale, getImage });
    const warp = folds > 0 ? borderDisplacement(entry, style.width, field) : null;
    if (warp) {
      displaceContextRect(s, rect.width, rect.height, warp.grid, folds, {
        scale,
        originX: rect.x / scale,
        originY: rect.y / scale,
        gridX: warp.gridX,
        gridY: warp.gridY,
      });
    }
    // Cut to the union of the band's visible clip regions (a mask unions robustly, whatever the path winding).
    const { canvas: mask, ctx: m } = acquireScratch('mask', rect.width, rect.height);
    m.setTransform(scale, 0, 0, scale, -rect.x, -rect.y);
    m.fillStyle = '#ffffff';
    for (const region of clipRegions) m.fill(getPath2D(region.path));
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = 'destination-in';
    s.drawImage(mask, 0, 0, rect.width, rect.height, 0, 0, rect.width, rect.height);
    s.globalCompositeOperation = 'source-over';
    piece = key ? storePiece(key, canvas, rect) : { canvas, rect };
  }
  compositeScratch(ctx, piece.canvas, piece.rect, { scale });
}

/**
 * Paint stage, shadow, regions and borders into ctx (identity transform, artboard × scale).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} frame  render frame from `createRenderFrame`
 */
export function paintBaseLayer(ctx, frame) {
  const { project, view, scale, layers, stageColor, coverage } = frame;
  if (layers.stage && stageColor) paintStage(ctx, stageColor, { scale });
  if (layers.shadow && project?.stage?.shadow !== false && coverage) {
    paintGarmentShadow(ctx, coverage, { scale, stageColor });
  }
  const regions = visibleRegions(project, view);
  if (layers.base || layers.prints) {
    for (const { region, style } of regions) paintRegion(ctx, frame, region, style);
  }
  if (!layers.borders) return;
  const byId = new Map(regions.map((entry) => [entry.region.id, entry.region]));
  for (const entry of view.borders ?? []) {
    const style = borderStyleOf(project, entry.id);
    if (!style?.visible || style.opacity <= 0 || style.width <= 0) continue;
    const clipRegions = (entry.clip ?? []).map((id) => byId.get(id)).filter(Boolean);
    if (clipRegions.length > 0) paintBand(ctx, frame, entry, style, clipRegions);
  }
}
