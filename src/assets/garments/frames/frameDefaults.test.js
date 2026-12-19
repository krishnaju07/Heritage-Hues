import { describe, expect, it } from 'vitest';
import { BLEND_IDS, BORDER_ARRANGEMENTS, CAPS, LIMITS, REPEAT_IDS, STAGE_BACKGROUNDS } from '@/constants';
import { BORDER_PRESET_IDS, getBorderPreset } from '@/assets/borders';
import { LOOK_REMIXES } from '@/assets/lookbook/remixes/index.js';
import { MOTIF_IDS } from '@/assets/motifs';
import { PALETTES } from '@/assets/palettes.js';
import { ARCHIVE_PRINT_PRESETS, getPrintPreset } from '@/assets/prints';
import { TEXTURES } from '@/assets/textures';
import { createProject } from '@/model';
import { FRAMES } from './index.js';

const HEX = /^#[0-9a-f]{6}$/i;
const inRange = (value, { min, max }) => Number.isFinite(value) && value >= min && value <= max;
const ARCHIVE_IDS = ARCHIVE_PRINT_PRESETS.map((p) => p.id);

function expectPrintLayer(p) {
  expect(MOTIF_IDS).toContain(p.source.motifId);
  expect(REPEAT_IDS).toContain(p.repeat);
  expect(BLEND_IDS).toContain(p.blend);
  expect(inRange(p.size, LIMITS.printSize)).toBe(true);
  expect(inRange(p.spacingX, LIMITS.printSpacing)).toBe(true);
  expect(inRange(p.spacingY, LIMITS.printSpacing)).toBe(true);
  expect(inRange(p.rotation, LIMITS.printRotation)).toBe(true);
  expect(inRange(p.angle, LIMITS.printAngle)).toBe(true);
  expect(inRange(p.offsetX, LIMITS.printOffset)).toBe(true);
  expect(inRange(p.offsetY, LIMITS.printOffset)).toBe(true);
  expect(inRange(p.opacity, LIMITS.opacity)).toBe(true);
  [p.single.x, p.single.y, p.radial.cx, p.radial.cy].forEach((v) => expect(inRange(v, { min: 0, max: 1 })).toBe(true));
  Object.values(p.colors).forEach((c) => expect(c).toMatch(HEX));
}

function expectBorderStyle(style) {
  expect(style.visible).toBe(true);
  expect(inRange(style.width, LIMITS.borderWidth)).toBe(true);
  expect(inRange(style.opacity, LIMITS.opacity)).toBe(true);
  if (style.background !== null) expect(style.background).toMatch(HEX);
  for (const l of [style.lines.outer, style.lines.inner]) {
    expect(l.color).toMatch(HEX);
    expect(inRange(l.width, LIMITS.borderLineWidth)).toBe(true);
    expect(inRange(l.inset, LIMITS.borderLineInset)).toBe(true);
  }
  expect(style.layers.length).toBeLessThanOrEqual(CAPS.borderLayers);
  for (const layer of style.layers) {
    expect(MOTIF_IDS).toContain(layer.source.motifId);
    expect(BORDER_ARRANGEMENTS.map((a) => a.id)).toContain(layer.arrangement);
    expect(inRange(layer.size, LIMITS.borderMotifSize)).toBe(true);
    expect(inRange(layer.spacing, LIMITS.borderMotifSpacing)).toBe(true);
    expect(inRange(layer.offset, LIMITS.borderMotifOffset)).toBe(true);
  }
}

describe('frame defaults', () => {
  it('dress each field in a different Print Archive preset, copied exactly', () => {
    const used = FRAMES.map((f) => f.defaults.printPresetId);
    expect(new Set(used).size).toBe(FRAMES.length);
    for (const f of FRAMES) {
      const preset = getPrintPreset(f.defaults.printPresetId);
      expect(ARCHIVE_IDS, f.id).toContain(preset?.id);
      const field = f.defaults.regions.field;
      expect(field).toMatchObject({ visible: true, color: preset.color, opacity: 1 });
      expect(field.prints).toEqual(preset.prints);
      expect(field.prints).not.toBe(preset.prints);
      expect(field.prints.length).toBeLessThanOrEqual(CAPS.printLayersPerRegion);
      field.prints.forEach(expectPrintLayer);
    }
  });

  it('edge every frame with a border preset, copied exactly, and no two frames share one', () => {
    const edges = FRAMES.map((f) => f.defaults.borders['edge-border'].presetId);
    expect(new Set(edges).size).toBe(FRAMES.length);
    for (const f of FRAMES) {
      for (const [slot, style] of Object.entries(f.defaults.borders)) {
        expect(f.borders.some((m) => m.id === slot), `${f.id} ${slot}`).toBe(true);
        expect(BORDER_PRESET_IDS).toContain(style.presetId);
        const { visible, ...rest } = style;
        expect(visible).toBe(true);
        expect(rest).toEqual(getBorderPreset(style.presetId).style);
        expectBorderStyle(style);
      }
      expect(Object.keys(f.defaults.borders).sort()).toEqual(f.borders.map((b) => b.id).sort());
    }
  });

  it('give every window a calm ground with one placed motif', () => {
    for (const f of FRAMES.filter((frame) => frame.regions.some((r) => r.id === 'panel'))) {
      const panel = f.defaults.regions.panel;
      expect(panel).toMatchObject({ visible: true, opacity: 1 });
      expect(panel.color).toMatch(HEX);
      expect(panel.prints).toHaveLength(1);
      expect(panel.prints[0].repeat).toBe('single');
      panel.prints.forEach(expectPrintLayer);
    }
    for (const f of FRAMES) expect(Object.keys(f.defaults.regions).sort()).toEqual(f.regions.map((r) => r.id).sort());
  });

  it('take the palette of the look that wears the archive print, or the print and border colours', () => {
    const lookByPrint = new Map(
      Object.entries(LOOK_REMIXES)
        .filter(([, remix]) => remix.printPresetId)
        .map(([number, remix]) => [remix.printPresetId, `look-${String(number).padStart(2, '0')}`]),
    );
    for (const f of FRAMES) {
      const { palette, printPresetId } = f.defaults;
      expect(palette.length).toBeGreaterThan(2);
      expect(palette.length).toBeLessThanOrEqual(CAPS.paletteSize);
      palette.forEach((c) => expect(c).toMatch(HEX));
      const look = lookByPrint.get(printPresetId);
      if (look) {
        const story = PALETTES.find((p) => p.source === look);
        expect(palette, `${f.id} wears ${look}`).toEqual([...story.colors]);
      } else {
        expect(palette[0]).toBe(getPrintPreset(printPresetId).color.toLowerCase());
        expect(new Set(palette).size).toBe(palette.length);
      }
    }
  });

  it('are paper and screens: no folds or sheen, a light shadow, the ivory stage, no weave', () => {
    const textureIds = TEXTURES.map((t) => t.id);
    for (const f of FRAMES) {
      expect(f.defaults.realism).toEqual({ folds: 0, shadows: 0.25, sheen: 0 });
      expect(f.defaults.stage).toEqual({ background: 'ivory', color: null, shadow: true });
      expect(STAGE_BACKGROUNDS.map((s) => s.id)).toContain(f.defaults.stage.background);
      expect(textureIds).toContain(f.defaults.fabric.textureId);
      expect(f.defaults.fabric.intensity).toBe(0);
    }
  });
});

describe('frames in the model', () => {
  it.each(FRAMES.map((f) => [f.id, f]))('createProject opens %s with its default design', (id, frame) => {
    const project = createProject({ garmentId: id });
    expect(project.garmentId).toBe(id);
    expect(Object.keys(project.regions)).toEqual(frame.regions.map((r) => r.id));
    expect(Object.keys(project.borders)).toEqual(frame.borders.map((b) => b.id));
    expect(project.regions.field.color).toBe(frame.defaults.regions.field.color);
    expect(project.regions.field.prints).toHaveLength(frame.defaults.regions.field.prints.length);
    expect(project.borders['edge-border'].presetId).toBe(frame.defaults.borders['edge-border'].presetId);
    expect(project.borders['edge-border'].layers).toHaveLength(frame.defaults.borders['edge-border'].layers.length);
    expect(project.palette).toEqual(frame.defaults.palette);
    const layerIds = [
      ...Object.values(project.regions).flatMap((r) => r.prints.map((p) => p.id)),
      ...Object.values(project.borders).flatMap((b) => b.layers.map((l) => l.id)),
    ];
    expect(new Set(layerIds).size).toBe(layerIds.length);
    layerIds.forEach((layerId) => expect(layerId).toMatch(/^lyr_/));
  });
});
