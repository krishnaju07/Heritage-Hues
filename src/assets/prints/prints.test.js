import { describe, expect, it } from 'vitest';
import { ARTBOARD, BLEND_IDS, CAPS, COLOR_SLOTS, LIMITS, REPEAT_IDS } from '@/constants';
import { getMotif } from '@/assets/motifs';
import { getBorderPreset } from '@/assets/borders';
import { ARCHIVE_PRINT_PRESETS, PRINT_PRESETS, PRINT_PRESET_IDS, getArchivePreset, getPrintPreset } from '@/assets/prints';

const HEX = /^#[0-9a-f]{6}$/i;
const LAYER_KEYS = ['angle', 'blend', 'colors', 'offsetX', 'offsetY', 'opacity', 'radial', 'repeat', 'rotation', 'scatter', 'single', 'size', 'source', 'spacingX', 'spacingY', 'visible'];
const within = (value, { min, max }) => {
  expect(value).toBeGreaterThanOrEqual(min);
  expect(value).toBeLessThanOrEqual(max);
};
const unit = { min: 0, max: 1 };
/** Height of a layer's motif box in garment units (size is the long side, §4.3). */
const boxHeight = (layer) => {
  const [w, h] = getMotif(layer.source.motifId).size;
  return (layer.size * h) / Math.max(w, h);
};

describe('print presets', () => {
  it('include the Print Archive 01–10 with archive numbers', () => {
    for (let n = 1; n <= 10; n += 1) {
      const number = String(n).padStart(2, '0');
      const preset = getPrintPreset(`archive-${number}`);
      expect(preset, number).not.toBeNull();
      expect(preset.archiveNumber).toBe(number);
      expect(getArchivePreset(n)).toBe(preset);
    }
    expect(ARCHIVE_PRINT_PRESETS.map((p) => p.archiveNumber)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']);
  });

  it('offer at least ten presets beyond the archive, with unique ids', () => {
    expect(PRINT_PRESETS.length - ARCHIVE_PRINT_PRESETS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(PRINT_PRESET_IDS).size).toBe(PRINT_PRESETS.length);
    expect(getPrintPreset('missing')).toBeNull();
  });

  it('link the banded archive fields to existing border presets', () => {
    expect(getPrintPreset('archive-09').borderPresetId).toBe('kalamkari-paisley-aubergine');
    expect(getPrintPreset('archive-10').borderPresetId).toBe('kalamkari-paisley-border');
    PRINT_PRESETS.filter((p) => p.borderPresetId).forEach((p) => expect(getBorderPreset(p.borderPresetId)).not.toBeNull());
  });

  describe.each(['archive-09', 'archive-10'])('%s band', (id) => {
    const [field, ground, ...band] = getPrintPreset(id).prints;
    const span = (layer) => [layer.offsetY - boxHeight(layer) / 2, layer.offsetY + boxHeight(layer) / 2];

    it('shows its band once per garment region, below the centre as on the swatch', () => {
      expect(field.spacingY).toBeLessThan(200);
      for (const layer of [ground, ...band]) {
        const pitch = boxHeight(layer) + layer.spacingY;
        // The next copy of the band lies outside even an artboard-tall region centred on the band.
        expect(pitch - Math.abs(layer.offsetY) - boxHeight(layer) / 2, layer.source.motifId).toBeGreaterThan(ARTBOARD.height / 2);
        expect(layer.offsetY).toBeLessThan(ARTBOARD.height / 4);
      }
      expect(ground.offsetY).toBeGreaterThan(0);
    });

    it('clears the field behind the paisley row with a continuous band ground', () => {
      expect(ground.source.motifId).toBe('geometric-beaded-band');
      expect(getMotif(ground.source.motifId).continuous).toBe(true);
      expect(ground.spacingX).toBe(0);
      const paisleys = band.find((layer) => layer.source.motifId === 'paisley-vine');
      const [top, bottom] = span(ground);
      const [rowTop, rowBottom] = span(paisleys);
      expect(top).toBeLessThanOrEqual(rowTop);
      expect(bottom).toBeGreaterThanOrEqual(rowBottom);
    });
  });

  describe.each(PRINT_PRESETS.map((p) => [p.id, p]))('%s', (id, preset) => {
    it('has preset metadata and a hex base colour', () => {
      expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)+$/);
      expect(['archive', 'look', 'ajrakh', 'kalamkari', 'paisley', 'floral', 'geometric']).toContain(preset.family);
      expect(preset.name.length).toBeGreaterThan(3);
      expect(preset.description.length).toBeGreaterThan(20);
      expect(preset.color).toMatch(HEX);
      if (preset.family !== 'archive') expect(preset.archiveNumber).toBeUndefined();
    });

    it('has 1–4 complete print layers within LIMITS', () => {
      expect(preset.prints.length).toBeGreaterThan(0);
      expect(preset.prints.length).toBeLessThanOrEqual(CAPS.printLayersPerRegion);
      for (const layer of preset.prints) {
        expect(Object.keys(layer).sort()).toEqual(LAYER_KEYS);
        expect(layer.visible).toBe(true);
        expect(layer.source.kind).toBe('motif');
        expect(getMotif(layer.source.motifId), layer.source.motifId).not.toBeNull();
        expect(REPEAT_IDS).toContain(layer.repeat);
        expect(BLEND_IDS).toContain(layer.blend);
        within(layer.size, LIMITS.printSize);
        within(layer.spacingX, LIMITS.printSpacing);
        within(layer.spacingY, LIMITS.printSpacing);
        within(layer.rotation, LIMITS.printRotation);
        within(layer.angle, LIMITS.printAngle);
        within(layer.offsetX, LIMITS.printOffset);
        within(layer.offsetY, LIMITS.printOffset);
        within(layer.opacity, LIMITS.opacity);
        within(layer.scatter.density, LIMITS.scatterDensity);
        within(layer.scatter.jitter, LIMITS.scatterJitter);
        expect(Number.isInteger(layer.scatter.seed)).toBe(true);
        expect(typeof layer.scatter.randomRotation).toBe('boolean');
        within(layer.radial.count, LIMITS.radialCount);
        within(layer.radial.rings, LIMITS.radialRings);
        within(layer.radial.cx, unit);
        within(layer.radial.cy, unit);
        within(layer.single.x, unit);
        within(layer.single.y, unit);
        for (const [slot, color] of Object.entries(layer.colors)) {
          expect(COLOR_SLOTS).toContain(slot);
          expect(color).toMatch(HEX);
        }
      }
    });

    it('is frozen', () => {
      expect(Object.isFrozen(preset)).toBe(true);
      expect(Object.isFrozen(preset.prints[0].colors)).toBe(true);
    });
  });
});
