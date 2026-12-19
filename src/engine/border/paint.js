/*
 * Border painting (§8.5): band background → decorative layers → inner and outer
 * edge lines. The caller clips ctx to the union of the slot's clip regions and
 * sets the garment-unit transform × scale.
 */
import { createCanvas } from '../canvas.js';
import { offsetPolyline } from '../geometry/index.js';
import { drawPlacements } from '../pattern/index.js';
import { bandOffset, buildBorderGeometry, removeLocalLoops } from './geometry.js';
import { borderMotifBox, computeBorderPlacements } from './layout.js';
import { drawStripSegment } from './strip.js';
import { normalizeBorderStyle } from './style.js';

const SIDES = ['left', 'center', 'right'];

function trace(ctx, points, closed) {
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  if (closed) ctx.closePath();
}

function fillBand(ctx, geometry, color) {
  ctx.beginPath();
  for (const segment of geometry.segments) {
    const inner = [...segment.innerEdge].reverse();
    if (segment.closed) {
      trace(ctx, segment.outerEdge, true);
      trace(ctx, inner, true);
    } else {
      trace(ctx, [...segment.outerEdge, ...inner], true);
    }
  }
  ctx.fillStyle = color;
  ctx.fill('nonzero');
}

/** Edge-line polyline at a band position, cached on the (cached) geometry segment. */
function edgeLinePoints(segment, side, width, position) {
  segment.lineCache ??= new Map();
  const key = `${side}|${width}|${position}`;
  let points = segment.lineCache.get(key);
  if (!points) {
    const offset = offsetPolyline(segment.source, bandOffset(side, width, position), { closed: segment.closed, miterLimit: 3 });
    points = removeLocalLoops(offset);
    if (segment.lineCache.size > 16) segment.lineCache.clear();
    segment.lineCache.set(key, points);
  }
  return points;
}

function strokeEdgeLine(ctx, geometry, line, edge, side, width) {
  if (!line.visible || line.width <= 0) return;
  const lineWidth = Math.min(line.width, width);
  const inward = (line.inset + lineWidth / 2) / width;
  const position = Math.max(-0.5, Math.min(0.5, edge === 'outer' ? -0.5 + inward : 0.5 - inward));
  ctx.beginPath();
  for (const segment of geometry.segments) trace(ctx, edgeLinePoints(segment, side, width, position), segment.closed);
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = line.color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  ctx.stroke();
}

/** Image for a layer at the pixel size it will be drawn at (asked again once the aspect is known). */
function imageFor(getImage, layer, width, scale) {
  if (typeof getImage !== 'function') return null;
  const height = layer.size * width * scale;
  const first = getImage(layer, height);
  if (!first) return null;
  const aspect = first.width / first.height;
  return aspect > 1.05 ? (getImage(layer, height * aspect) ?? first) : first;
}

function paintLayer(ctx, geometry, layer, band, getImage) {
  if (!layer.visible || layer.opacity <= 0) return;
  const image = imageFor(getImage, layer, band.width, band.scale);
  if (!image || !(image.width > 0) || !(image.height > 0)) return;
  const aspect = image.width / image.height;
  ctx.save();
  ctx.globalAlpha *= layer.opacity;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const segment of geometry.segments) {
    if (layer.mode === 'strip') {
      drawStripSegment(ctx, segment, layer, image, band);
    } else {
      const [mw, mh] = borderMotifBox(layer, band.width, aspect);
      drawPlacements(ctx, image, computeBorderPlacements(segment, layer, { ...band, aspect }), mw, mh);
    }
  }
  ctx.restore();
}

/**
 * Paint a border band.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{
 *   viewBorder: { path: string, side?: 'left'|'center'|'right' },
 *   style: object,
 *   scale?: number,
 *   getImage?: (layer: object, pixelSize: number) => CanvasImageSource | null,
 *   periodic?: boolean,
 * }} options style = BorderStyle (§4.4); scale = device px per garment unit; getImage returns the
 *   decoded image for a layer at a long-side pixel size, or null while it loads (that layer is skipped);
 *   periodic = divide open paths exactly into whole repeats (seamless strips)
 */
export function paintBorder(ctx, { viewBorder, style, scale = 1, getImage, periodic = false }) {
  if (!ctx) return;
  const st = normalizeBorderStyle(style);
  if (!st.visible || st.opacity <= 0) return;
  const side = SIDES.includes(viewBorder?.side) ? viewBorder.side : 'center';
  const geometry = buildBorderGeometry(viewBorder, st.width);
  if (geometry.segments.length === 0) return;
  const band = { width: st.width, side, scale: Number.isFinite(scale) && scale > 0 ? scale : 1, periodic };

  ctx.save();
  ctx.globalAlpha *= st.opacity;
  if (st.background) fillBand(ctx, geometry, st.background);
  for (const layer of st.layers) paintLayer(ctx, geometry, layer, band, getImage);
  strokeEdgeLine(ctx, geometry, st.lines.outer, 'outer', side, st.width);
  strokeEdgeLine(ctx, geometry, st.lines.inner, 'inner', side, st.width);
  ctx.restore();
}

/**
 * A straight band of a border style: border artwork export and library thumbnails.
 * Travels left → right with the outer edge at the bottom, so motifs stand upright. Motifs and
 * strips divide the length exactly (periodic), so strips placed end to end repeat seamlessly.
 *
 * @param {object} style BorderStyle
 * @param {{ length: number, scale?: number, getImage?: Function, periodic?: boolean }} options
 *   length in garment units; the canvas is length × width at `scale` px per unit
 * @returns {HTMLCanvasElement | OffscreenCanvas}
 */
export function renderBorderStrip(style, { length, scale = 1, getImage, periodic = true } = {}) {
  const st = normalizeBorderStyle(style);
  const len = Number.isFinite(length) && length > 0 ? length : st.width * 8;
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const canvas = createCanvas(len * s, st.width * s);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context is not available');
  ctx.setTransform(canvas.width / len, 0, 0, canvas.height / st.width, 0, 0);
  const viewBorder = { path: `M0 ${st.width} L${len} ${st.width}`, side: 'left' };
  paintBorder(ctx, { viewBorder, style: { ...style, visible: true }, scale: s, getImage, periodic });
  return canvas;
}
