/*
 * Procedural grounds: ivory paper, board-formed concrete (the lookbook's
 * walls, with formwork joints and tie holes) and charcoal. Deterministic for
 * a seed, so a preview and its export are identical.
 */
import { getKeepsakeGround } from '@/assets/keepsakes';
import { createCanvas } from '@/engine/canvas.js';

/** Small fast PRNG (mulberry32): same seed, same sequence. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a hash of a string → 32-bit seed. */
export function hashSeed(text) {
  let hash = 0x811c9dc5;
  for (const char of String(text)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

const noiseTiles = new Map();

/** Tileable per-pixel grey noise (cached per seed): fine grain for paper and stone. */
function grainTile(seed) {
  const key = seed % 8;
  if (noiseTiles.has(key)) return noiseTiles.get(key);
  const size = 192;
  const tile = createCanvas(size, size);
  const tctx = tile.getContext('2d');
  const image = tctx.createImageData(size, size);
  const random = createRandom(9000 + key);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = 96 + Math.floor(random() * 64);
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  tctx.putImageData(image, 0, 0);
  noiseTiles.set(key, tile);
  return tile;
}

/** Soft value-noise blotches: a tiny random field smoothed up to the box. */
function paintBlotches(ctx, box, random, { cells, alpha, mode, range = 1 }) {
  const aspect = box.width / box.height;
  const cols = Math.max(2, Math.round(cells * Math.sqrt(aspect)));
  const rows = Math.max(2, Math.round(cells / Math.sqrt(aspect)));
  const field = createCanvas(cols, rows);
  const fctx = field.getContext('2d');
  const image = fctx.createImageData(cols, rows);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.floor(128 + (random() - 0.5) * 255 * range);
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  fctx.putImageData(image, 0, 0);
  // Two-step upscale softens bilinear creases.
  const mid = createCanvas(cols * 8, rows * 8);
  const mctx = mid.getContext('2d');
  mctx.imageSmoothingEnabled = true;
  mctx.imageSmoothingQuality = 'high';
  mctx.drawImage(field, 0, 0, mid.width, mid.height);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mid, box.x, box.y, box.width, box.height);
  ctx.restore();
}

function paintGrain(ctx, box, seed, alpha, mode) {
  const pattern = ctx.createPattern(grainTile(seed), 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = pattern;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.restore();
}

/** Light falling from the upper left, darker toward the lower right edge. */
function paintLight(ctx, box, strength) {
  const g = ctx.createLinearGradient(box.x, box.y, box.x + box.width, box.y + box.height);
  g.addColorStop(0, `rgba(255, 250, 240, ${0.5 * strength})`);
  g.addColorStop(0.55, 'rgba(255, 250, 240, 0)');
  g.addColorStop(1, `rgba(40, 30, 20, ${0.6 * strength})`);
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = g;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.restore();
}

/** Board-form joints and round tie holes, as on the lookbook's concrete walls. */
function paintFormwork(ctx, box, random, unit, holes) {
  const spacingY = unit * 58;
  const spacingX = unit * 34;
  const offsetY = random() * spacingY;
  ctx.save();
  ctx.lineWidth = Math.max(1, unit * 0.22);
  for (let y = box.y + offsetY; y < box.y + box.height; y += spacingY) {
    ctx.strokeStyle = 'rgba(70, 56, 42, 0.16)';
    ctx.beginPath();
    ctx.moveTo(box.x, y);
    ctx.lineTo(box.x + box.width, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.18)';
    ctx.beginPath();
    ctx.moveTo(box.x, y + ctx.lineWidth);
    ctx.lineTo(box.x + box.width, y + ctx.lineWidth);
    ctx.stroke();
  }
  const radius = unit * 1.7;
  const offsetX = random() * spacingX;
  if (!holes) {
    ctx.restore();
    return;
  }
  for (let y = box.y + offsetY + spacingY / 2; y < box.y + box.height; y += spacingY) {
    for (let x = box.x + offsetX; x < box.x + box.width; x += spacingX) {
      const cx = x + (random() - 0.5) * unit;
      const cy = y + (random() - 0.5) * unit;
      const hole = ctx.createRadialGradient(cx, cy - radius * 0.2, radius * 0.1, cx, cy, radius);
      hole.addColorStop(0, 'rgba(45, 35, 27, 0.55)');
      hole.addColorStop(0.65, 'rgba(70, 56, 42, 0.32)');
      hole.addColorStop(1, 'rgba(70, 56, 42, 0)');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 248, 236, 0.22)';
      ctx.lineWidth = Math.max(1, unit * 0.25);
      ctx.beginPath();
      ctx.arc(cx, cy + unit * 0.15, radius * 0.92, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Air pores: small dark pits with a lit lower rim. */
function paintPores(ctx, box, random, unit) {
  const count = Math.min(900, Math.round((box.width * box.height) / (unit * unit * 30)));
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const x = box.x + random() * box.width;
    const y = box.y + random() * box.height;
    const r = unit * (0.06 + random() * random() * random() * 0.6);
    ctx.fillStyle = `rgba(66, 52, 40, ${0.07 + random() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.7 + random() * 0.3), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Fill a box with a ground.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {'paper'|'stone'|'charcoal'} groundId
 * @param {{ seed?: number, unit?: number, formwork?: boolean, holes?: boolean }} [options] unit = 1 % of the
 *        keepsake's short side; formwork = board joints; holes = tie holes (off where text is set)
 */
export function paintGround(ctx, box, groundId, { seed = 1, unit, formwork = true, holes = true } = {}) {
  const ground = getKeepsakeGround(groundId) ?? getKeepsakeGround('paper');
  const u = unit ?? Math.min(box.width, box.height) / 100;
  const random = createRandom(seed + groundId.length * 7919);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  ctx.fillStyle = ground.base;
  ctx.fillRect(box.x, box.y, box.width, box.height);

  if (ground.id === 'stone') {
    paintBlotches(ctx, box, random, { cells: 4, alpha: 0.3, mode: 'soft-light', range: 0.6 });
    paintBlotches(ctx, box, random, { cells: 11, alpha: 0.16, mode: 'soft-light', range: 0.7 });
    paintBlotches(ctx, box, random, { cells: 46, alpha: 0.1, mode: 'soft-light', range: 0.8 });
    if (formwork) paintFormwork(ctx, box, random, u, holes);
    paintPores(ctx, box, random, u);
    paintGrain(ctx, box, seed, 0.5, 'soft-light');
    paintLight(ctx, box, 0.55);
  } else if (ground.id === 'charcoal') {
    paintBlotches(ctx, box, random, { cells: 6, alpha: 0.18, mode: 'soft-light' });
    paintGrain(ctx, box, seed, 0.1, 'screen');
    paintLight(ctx, box, 0.3);
  } else {
    paintBlotches(ctx, box, random, { cells: 7, alpha: 0.08, mode: 'soft-light' });
    paintGrain(ctx, box, seed, 0.22, 'soft-light');
    paintLight(ctx, box, 0.18);
  }
  ctx.restore();
}
