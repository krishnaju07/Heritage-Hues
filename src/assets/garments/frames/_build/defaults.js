/*
 * A frame's "original" design (GarmentDefaults) is built from the shipped
 * presets, never re-typed: the field takes a Print Archive preset's base
 * colour and print layers, the edge takes a border preset's complete style.
 * Copies are deep, so a frame never shares objects with the preset library.
 * Layer ids are left to the model, which issues fresh ones per project.
 */
import { getBorderPreset } from '@/assets/borders';
import { getPalette } from '@/assets/palettes.js';
import { getPrintPreset } from '@/assets/prints';

/** Paper and screens: no folds, no sheen, a light contact shadow on the stage. */
export const FRAME_REALISM = Object.freeze({ folds: 0, shadows: 0.25, sheen: 0 });
export const FRAME_STAGE = Object.freeze({ background: 'ivory', color: null, shadow: true });
/** Keepsakes are printed or shown on screen, not woven: the weave texture is off. */
export const FRAME_FABRIC = Object.freeze({ textureId: 'cotton', intensity: 0 });

const copy = (value) => structuredClone(value);

function printPreset(id) {
  const preset = getPrintPreset(id);
  if (!preset) throw new Error(`keepsake frame: unknown print preset "${id}"`);
  return preset;
}

function borderPreset(id) {
  const preset = getBorderPreset(id);
  if (!preset) throw new Error(`keepsake frame: unknown border preset "${id}"`);
  return preset;
}

/**
 * Region style of a print preset: its base colour and every print layer.
 * @param {string} presetId  e.g. 'archive-06'
 */
export function presetRegion(presetId) {
  const preset = printPreset(presetId);
  return { visible: true, color: preset.color, opacity: 1, prints: copy(preset.prints) };
}

/**
 * Border style of a border preset (presetId kept, so the inspector names it).
 * @param {string} presetId
 */
export function presetBorder(presetId) {
  return { visible: true, ...copy(borderPreset(presetId).style) };
}

/**
 * Palette of a colour story (the lookbook look that wears the frame's archive print).
 * @param {string} paletteId
 */
export function storyPalette(paletteId) {
  const palette = getPalette(paletteId);
  if (!palette) throw new Error(`keepsake frame: unknown palette "${paletteId}"`);
  return [...palette.colors];
}

/**
 * Palette gathered from a print preset and a border preset, for archive prints
 * no look wears: base colour first, then every distinct layer colour.
 * @param {string} printId
 * @param {string} borderId
 * @param {number} [limit]
 */
export function presetPalette(printId, borderId, limit = 8) {
  const print = printPreset(printId);
  const border = borderPreset(borderId).style;
  const colors = [
    print.color,
    ...print.prints.flatMap((p) => Object.values(p.colors)),
    border.background,
    ...border.layers.flatMap((l) => Object.values(l.colors)),
    border.lines.outer.color,
  ];
  const seen = new Set();
  const out = [];
  for (const c of colors) {
    const key = typeof c === 'string' ? c.toLowerCase() : null;
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out.slice(0, limit);
}

/**
 * Complete defaults for a frame.
 * @param {object} spec
 * @param {string} spec.print            print preset on the field
 * @param {string} spec.border           border preset on edge-border
 * @param {string[]} spec.palette
 * @param {object} [spec.panel]          RegionStyle of the window
 * @param {string} [spec.panelBorder]    border preset on panel-border
 */
export function frameDefaults({ print, border, palette, panel = null, panelBorder = null }) {
  return {
    /** Informational, like a BorderStyle's presetId: the print preset the field was dressed in. */
    printPresetId: print,
    palette,
    regions: { field: presetRegion(print), ...(panel ? { panel } : {}) },
    borders: {
      'edge-border': presetBorder(border),
      ...(panelBorder ? { 'panel-border': presetBorder(panelBorder) } : {}),
    },
    fabric: { ...FRAME_FABRIC },
    realism: { ...FRAME_REALISM },
    stage: { ...FRAME_STAGE },
  };
}
