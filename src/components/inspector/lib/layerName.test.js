import { describe, expect, it } from 'vitest';
import { LAYER_NAME_LENGTH, layerDisplayName, renameLayerPatch } from './layerName.js';

describe('layerDisplayName', () => {
  it('prefers the custom name and falls back to the artwork name', () => {
    expect(layerDisplayName({ name: 'Hem vines' }, 'Kalamkari vine')).toBe('Hem vines');
    expect(layerDisplayName({ name: '' }, 'Kalamkari vine')).toBe('Kalamkari vine');
    expect(layerDisplayName({ name: '   ' }, 'Kalamkari vine')).toBe('Kalamkari vine');
    expect(layerDisplayName({}, 'Kalamkari vine')).toBe('Kalamkari vine');
  });
});

describe('renameLayerPatch', () => {
  it('sanitises: trims, collapses spaces and strips control characters', () => {
    expect(renameLayerPatch({}, '  Hem \u0007 vines  ', 'Star')).toEqual({ name: 'Hem vines' });
  });

  it(`caps the name at ${LAYER_NAME_LENGTH} characters`, () => {
    const patch = renameLayerPatch({}, 'x'.repeat(90), 'Star');
    expect(patch.name).toHaveLength(LAYER_NAME_LENGTH);
  });

  it('clearing the field or typing the artwork name drops the custom name', () => {
    expect(renameLayerPatch({ name: 'Hem vines' }, '', 'Star')).toEqual({ name: '' });
    expect(renameLayerPatch({ name: 'Hem vines' }, 'Star', 'Star')).toEqual({ name: '' });
  });

  it('returns null when nothing would change', () => {
    expect(renameLayerPatch({ name: 'Hem vines' }, ' Hem vines ', 'Star')).toBeNull();
    expect(renameLayerPatch({}, 'Star', 'Star')).toBeNull();
    expect(renameLayerPatch({ name: '' }, '   ', 'Star')).toBeNull();
  });
});
