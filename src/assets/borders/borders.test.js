import { describe, expect, it } from 'vitest';
import { BORDER_ARRANGEMENTS, CAPS, COLOR_SLOTS, LIMITS } from '@/constants';
import { ID_PATTERN } from '@/utils';
import { getMotif } from '@/assets/motifs';
import { BORDER_PRESETS, BORDER_PRESET_IDS, borderPresetsByFamily, getBorderPreset } from '@/assets/borders';

const HEX = /^#[0-9a-f]{6}$/i;
const REQUIRED = ['ajrakh-kangura-border', 'ajrakh-star-band', 'ajrakh-chevron-band', 'kalamkari-vine-border', 'kalamkari-lotus-border', 'kalamkari-paisley-border', 'classic-zari-line', 'classic-temple'];
const within = (value, { min, max }) => {
  expect(value).toBeGreaterThanOrEqual(min);
  expect(value).toBeLessThanOrEqual(max);
};

describe('border presets', () => {
  it('include every required id and enough of each family', () => {
    REQUIRED.forEach((id) => expect(getBorderPreset(id), id).not.toBeNull());
    expect(borderPresetsByFamily('ajrakh').length).toBeGreaterThanOrEqual(8);
    expect(borderPresetsByFamily('kalamkari').length).toBeGreaterThanOrEqual(8);
    expect(borderPresetsByFamily('classic').length).toBeGreaterThanOrEqual(4);
    expect(new Set(BORDER_PRESET_IDS).size).toBe(BORDER_PRESETS.length);
  });

  it('return null for unknown ids', () => {
    expect(getBorderPreset('nope')).toBeNull();
    expect(getBorderPreset(42)).toBeNull();
  });

  describe.each(BORDER_PRESETS.map((p) => [p.id, p]))('%s', (id, preset) => {
    const { style } = preset;

    it('has preset metadata', () => {
      expect(['ajrakh', 'kalamkari', 'classic']).toContain(preset.family);
      expect(preset.name.length).toBeGreaterThan(2);
      expect(preset.description.length).toBeGreaterThan(20);
      expect(style.presetId).toBe(id);
      expect(style).not.toHaveProperty('visible');
    });

    it('is a complete BorderStyle within LIMITS', () => {
      expect(Object.keys(style).sort()).toEqual(['background', 'layers', 'lines', 'opacity', 'presetId', 'width']);
      within(style.width, LIMITS.borderWidth);
      within(style.opacity, LIMITS.opacity);
      if (style.background !== null) expect(style.background).toMatch(HEX);
      for (const side of ['outer', 'inner']) {
        const l = style.lines[side];
        expect(Object.keys(l).sort()).toEqual(['color', 'inset', 'visible', 'width']);
        expect(typeof l.visible).toBe('boolean');
        expect(l.color).toMatch(HEX);
        within(l.width, LIMITS.borderLineWidth);
        within(l.inset, LIMITS.borderLineInset);
      }
    });

    it('has valid layers that reference library motifs', () => {
      expect(style.layers.length).toBeGreaterThan(0);
      expect(style.layers.length).toBeLessThanOrEqual(CAPS.borderLayers);
      for (const layer of style.layers) {
        expect(Object.keys(layer).sort()).toEqual(['arrangement', 'colors', 'id', 'mode', 'offset', 'opacity', 'rotation', 'size', 'source', 'spacing', 'visible']);
        expect(layer.id).toMatch(ID_PATTERN);
        expect(['motif', 'strip']).toContain(layer.mode);
        expect(layer.source.kind).toBe('motif');
        expect(getMotif(layer.source.motifId), layer.source.motifId).not.toBeNull();
        expect(BORDER_ARRANGEMENTS.map((a) => a.id)).toContain(layer.arrangement);
        within(layer.size, LIMITS.borderMotifSize);
        within(layer.spacing, LIMITS.borderMotifSpacing);
        within(layer.offset, LIMITS.borderMotifOffset);
        within(layer.rotation, LIMITS.printRotation);
        within(layer.opacity, LIMITS.opacity);
        for (const [slot, color] of Object.entries(layer.colors)) {
          expect(COLOR_SLOTS).toContain(slot);
          expect(color).toMatch(HEX);
        }
      }
    });

    it('runs butted continuous bands as strips so they bend with hems and necklines', () => {
      for (const layer of style.layers) {
        const motif = getMotif(layer.source.motifId);
        // Rigid motifs placed edge to edge step at every join on a curve; strips are sliced along it.
        if (layer.spacing === 0) expect(layer.mode, `${layer.id} butts motifs edge to edge`).toBe('strip');
        // Strip artwork is tiled end to end, so it must be drawn to join without a seam.
        if (layer.mode === 'strip') expect(motif.continuous, `${layer.id} strips ${motif.id}`).toBe(true);
      }
    });

    it('is frozen', () => {
      expect(Object.isFrozen(preset)).toBe(true);
      expect(Object.isFrozen(style.layers[0])).toBe(true);
    });
  });
});
