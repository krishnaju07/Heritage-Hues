import { describe, expect, it } from 'vitest';
import { getSampleLook } from '@/assets/lookbook';
import { PALETTES } from '@/assets/palettes.js';
import { getPrintPreset } from '@/assets/prints';
import { createProject } from '@/model';
import { dressFrame, lookDressing } from './dressFrame.js';

const frame = () => createProject({ garmentId: 'frame-postcard' });

describe('lookDressing', () => {
  it('finds the look colour story and main print', () => {
    const { palette, printPresetId } = lookDressing('04');
    expect(palette.id).toBe('look-04-crimson-lattice');
    expect(printPresetId).toBe(getSampleLook('04').remix.printPresetId);
  });

  it('is empty for an unknown look', () => {
    expect(lookDressing('99')).toEqual({ palette: null, printPresetId: null });
    expect(lookDressing(undefined)).toEqual({ palette: null, printPresetId: null });
  });
});

describe('dressFrame', () => {
  it('leaves the frame alone without a look or print', () => {
    const project = frame();
    expect(dressFrame(project, {})).toBe(project);
  });

  it('applies the look colour story and its main print on the field', () => {
    const dressed = dressFrame(frame(), { lookNumber: '04' });
    const story = PALETTES.find((p) => p.id === 'look-04-crimson-lattice');
    expect(dressed.palette.map((c) => c.toLowerCase())).toEqual(story.colors.map((c) => c.toLowerCase()));
    const preset = getPrintPreset(lookDressing('04').printPresetId);
    expect(dressed.regions.field.color.toLowerCase()).toBe(preset.color.toLowerCase());
    expect(dressed.regions.field.prints).toHaveLength(preset.prints.length);
  });

  it('lets ?print win over the look print', () => {
    const dressed = dressFrame(frame(), { lookNumber: '04', printPresetId: 'archive-02' });
    expect(dressed.regions.field.color.toLowerCase()).toBe(getPrintPreset('archive-02').color.toLowerCase());
  });
});
