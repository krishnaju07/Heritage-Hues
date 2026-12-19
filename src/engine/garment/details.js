/*
 * Details layer (ARCHITECTURE §8.7, last step): piece edges, topstitched
 * seams, darts, pleats, ties, buttons and the outline. Inks are translucent
 * and paired with a faint light edge, so lines read on black as well as ivory.
 */
import { darken, isDark, lighten } from '@/engine/color';
import { context2d, newCanvas } from '@/engine/fabric/canvasKit.js';
import { canvasCost, createLru } from '@/engine/fabric/lru.js';
import { runSteps } from '@/engine/cooperative.js';
import { flattenPath, getPath2D, isPointInPath } from '@/engine/geometry';
import { regionStyleOf, visibleRegions } from './projectView.js';
import { resolveStageColor } from './stage.js';

const INK = (alpha) => `rgba(30, 21, 18, ${alpha})`;
const GLINT = (alpha) => `rgba(255, 250, 240, ${alpha})`;
const BUTTON_FACE = '#efe7da';
const detailsCache = new WeakMap();

function strokeWithGlint(ctx, path, { width, alpha, glint = 0.14, dash = null }) {
  ctx.setLineDash(dash ?? []);
  ctx.save();
  ctx.translate(0.55, 0.65);
  ctx.strokeStyle = GLINT(glint);
  ctx.lineWidth = width * 0.9;
  ctx.stroke(path);
  ctx.restore();
  ctx.strokeStyle = INK(alpha);
  ctx.lineWidth = width;
  ctx.stroke(path);
  ctx.setLineDash([]);
}

function paintButton(ctx, { x, y, r }) {
  const radius = Math.max(2, Number(r) || 7);
  ctx.save();
  ctx.shadowColor = INK(0.35);
  ctx.shadowBlur = radius * 0.5;
  ctx.shadowOffsetX = radius * 0.12;
  ctx.shadowOffsetY = radius * 0.2;
  const face = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
  face.addColorStop(0, lighten(BUTTON_FACE, 0.5) ?? BUTTON_FACE);
  face.addColorStop(0.7, BUTTON_FACE);
  face.addColorStop(1, darken(BUTTON_FACE, 0.22) ?? BUTTON_FACE);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK(0.35);
  ctx.lineWidth = Math.max(0.5, radius * 0.08);
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK(0.55);
  const hole = radius * 0.13;
  for (const [hx, hy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.arc(x + hx * radius * 0.25, y + hy * radius * 0.25, hole, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * A punched hole (a bookmark's tassel hole): the stage shows through a clean circle, with a faint
 * inner shadow where the card's cut edge turns away from the light, and no thread holes.
 */
function paintHole(ctx, { x, y, r }, stageColor) {
  const radius = Math.max(1.5, Number(r) || 7);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = stageColor;
  ctx.fill();
  // Inner shadow, heavier toward the top-left key light's far side of the cut.
  const shade = ctx.createRadialGradient(x + radius * 0.18, y + radius * 0.22, radius * 0.55, x, y, radius);
  shade.addColorStop(0, INK(0));
  shade.addColorStop(0.75, INK(0.06));
  shade.addColorStop(1, INK(0.3));
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineWidth = Math.max(0.5, radius * 0.07);
  ctx.strokeStyle = INK(0.32);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius + ctx.lineWidth * 0.6, Math.PI * 0.05, Math.PI * 0.55);
  ctx.strokeStyle = GLINT(0.35);
  ctx.stroke();
  ctx.restore();
}

/** A detail drawn as a punched hole: kind 'hole', or a 'button' on a keepsake frame. */
export const isHoleDetail = (detail, garment) => detail?.kind === 'hole' || (detail?.kind === 'button' && garment?.kind === 'frame');

/** A tie / drawstring: a rounded cord in the colour of the piece it sits on. */
function paintTie(ctx, path, color) {
  const cord = color ?? '#d9cfc1';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK(0.45);
  ctx.lineWidth = 5.2;
  ctx.stroke(path);
  ctx.strokeStyle = cord;
  ctx.lineWidth = 3.8;
  ctx.stroke(path);
  ctx.strokeStyle = isDark(cord) ? GLINT(0.22) : GLINT(0.45);
  ctx.lineWidth = 1.1;
  ctx.save();
  ctx.translate(-0.6, -0.7);
  ctx.stroke(path);
  ctx.restore();
}

/** Colour of the topmost visible piece under the start of a path. */
function pieceColorAt(project, view, d) {
  const start = flattenPath(d, { tolerance: 1 })[0]?.points?.[0];
  if (!start) return null;
  for (let i = view.regions.length - 1; i >= 0; i -= 1) {
    const region = view.regions[i];
    const style = regionStyleOf(project, region.id);
    if (style.visible && isPointInPath(region.path, start[0], start[1])) return style.color;
  }
  return null;
}

function paintDetail(ctx, detail, frame) {
  const { project, view } = frame;
  // Guides (e.g. the wallpaper clock zone) are layout hints, never part of the artwork:
  // painting them would bake them into downloads, and preview must match the download.
  if (!detail || detail.guide) return;
  if (isHoleDetail(detail, frame.garment)) {
    if ([detail.x, detail.y].every(Number.isFinite)) paintHole(ctx, detail, holeColor(frame));
    return;
  }
  if (detail.kind === 'button') {
    if ([detail.x, detail.y].every(Number.isFinite)) paintButton(ctx, detail);
    return;
  }
  if (typeof detail.path !== 'string') return;
  const path = getPath2D(detail.path);
  if (detail.kind === 'tie') paintTie(ctx, path, pieceColorAt(project, view, detail.path));
  else if (detail.kind === 'pleat') {
    ctx.save();
    ctx.shadowColor = INK(0.35);
    ctx.shadowBlur = 2.5;
    ctx.shadowOffsetX = 1.2;
    strokeWithGlint(ctx, path, { width: 1.1, alpha: 0.42 });
    ctx.restore();
  } else if (detail.kind === 'dart') strokeWithGlint(ctx, path, { width: 1, alpha: 0.4 });
  else strokeWithGlint(ctx, path, { width: 0.95, alpha: 0.36 });
}

function* paintDetailsSteps(ctx, frame) {
  const { project, view, scale } = frame;
  const regions = visibleRegions(project, view);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Piece edges (construction lines of the technical flat).
  for (const { region } of regions) strokeWithGlint(ctx, getPath2D(region.path), { width: 0.9, alpha: 0.26, glint: 0.1 });
  yield null;
  // Topstitching along the seams.
  for (const seam of view.seams ?? []) {
    if (typeof seam === 'string' && seam) {
      strokeWithGlint(ctx, getPath2D(seam), { width: 0.85, alpha: 0.42, glint: 0.16, dash: [4.4, 2.8] });
    }
  }
  yield null;
  for (const detail of view.details ?? []) paintDetail(ctx, detail, frame);
  yield null;
  // Outline: the silhouette when everything shows, otherwise the visible pieces.
  const outlines = regions.length === view.regions.length ? [view.silhouette] : regions.map(({ region }) => region.path);
  for (const d of outlines) strokeWithGlint(ctx, getPath2D(d), { width: 1.7, alpha: 0.55, glint: 0.08 });
}

/** What shows through a punched hole: the stage, or the default stage on transparent renders. */
const holeColor = (frame) => frame.stageColor ?? resolveStageColor(frame.project) ?? FALLBACK_STAGE;
const FALLBACK_STAGE = '#f4efe6';

/** Signature of what the details depend on: visible pieces, the colours under ties, the stage behind holes. */
function detailsKey(frame) {
  const { project, view, width, height, scale } = frame;
  const shown = new Set(visibleRegions(project, view).map(({ region }) => region.id));
  const visible = view.regions.map((region) => (shown.has(region.id) ? 1 : 0)).join('');
  const ties = (view.details ?? []).some((detail) => detail?.kind === 'tie')
    ? view.regions.map((region) => regionStyleOf(project, region.id).color).join(',')
    : '';
  const holes = (view.details ?? []).some((detail) => isHoleDetail(detail, frame.garment)) ? holeColor(frame) : '';
  return `${width}x${height}@${scale}|${visible}|${ties}${holes ? `|${holes}` : ''}`;
}

/**
 * Details canvas of a frame (cached). Transparent; draw source-over last.
 * @returns {HTMLCanvasElement|OffscreenCanvas}
 */
export function getDetailsLayer(frame) {
  return runSteps(detailsLayerSteps(frame));
}

/**
 * Step generator of getDetailsLayer (engine/cooperative.js). Uncached frames (large exports) always
 * get a fresh canvas of their own, which the caller may release once drawn.
 * @returns {Generator<null, HTMLCanvasElement|OffscreenCanvas>}
 */
export function* detailsLayerSteps(frame) {
  const { view, width, height } = frame;
  let cache = detailsCache.get(view);
  if (!cache) {
    cache = createLru({ max: 4, maxCost: 24_000_000, costOf: canvasCost });
    detailsCache.set(view, cache);
  }
  const key = detailsKey(frame);
  const cached = frame.cacheable ? cache.get(key) : undefined;
  if (cached) return cached;
  const canvas = newCanvas(width, height);
  yield* paintDetailsSteps(context2d(canvas), frame);
  return frame.cacheable ? cache.set(key, canvas) : canvas;
}
