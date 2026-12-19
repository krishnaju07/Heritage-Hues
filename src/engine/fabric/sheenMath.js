/*
 * Sheen of lustrous cloth (pure). Silk, satin and velvet catch the key light
 * in highlight bands along the folds. The bands are anisotropic: a fold whose
 * slope runs along the threads (the texture's sheen angle) flashes brightly,
 * one running across them barely changes, as with real filament yarns.
 */
import { clamp, toRadians } from '@/utils/math.js';
import { gradient, KEY_LIGHT } from './foldMath.js';

/**
 * @param {Float32Array} height   fold height grid (garment units)
 * @param {{ cols: number, rows: number, cell: number }} grid
 * @param {{ strength: number, angle: number, width: number }} sheen   TextureParams.sheen
 * @param {{ weave?: string, artboard?: { width: number, height: number } }} [options]
 * @returns {Float32Array} highlight alpha 0…1 per grid cell
 */
export function computeSheen(height, grid, sheen, { weave = 'plain', artboard = { width: 1200, height: 1500 } } = {}) {
  const { cols, rows, cell } = grid;
  const out = new Float32Array(cols * rows);
  const strength = clamp(Number(sheen?.strength) || 0, 0, 1);
  if (strength === 0) return out;
  const width = clamp(Number.isFinite(sheen?.width) ? sheen.width : 0.5, 0, 1);
  const angle = toRadians(Number(sheen?.angle) || 0);
  const tx = Math.cos(angle);
  const ty = Math.sin(angle);
  const sharpness = 1 + (1 - width) * 2.2;
  const pile = weave === 'pile';
  const { gx, gy } = gradient(height, grid);
  const [lx, ly, lz] = KEY_LIGHT;
  // Broad specular glow where a softly rounded body would face the key light.
  const glowX = artboard.width * 0.34;
  const glowY = artboard.height * 0.3;
  const glowR = Math.hypot(artboard.width, artboard.height) * (0.35 + width * 0.25);

  for (let r = 0; r < rows; r += 1) {
    const y = (r + 0.5) * cell;
    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      const nx = -gx[i];
      const ny = -gy[i];
      const facing = ((nx * lx + ny * ly + lz) / Math.sqrt(nx * nx + ny * ny + 1) - lz) / 0.3;
      const slope = Math.hypot(gx[i], gy[i]);
      const along = slope > 1e-6 ? Math.abs(gx[i] * tx + gy[i] * ty) / slope : 0;
      const band = pile ? Math.pow(Math.min(1, Math.abs(facing)), 0.7) : Math.pow(clamp(facing, 0, 1), sharpness);
      const x = (c + 0.5) * cell;
      const distance = Math.hypot(x - glowX, y - glowY) / glowR;
      const glow = distance < 1 ? (1 - distance * distance) ** 2 : 0;
      const value = band * (0.35 + 0.65 * along) * 0.78 + glow * (pile ? 0.12 : 0.26);
      out[i] = Math.min(0.62, value * strength);
    }
  }
  return out;
}
