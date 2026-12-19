import { describe, expect, it } from 'vitest';
import { FABRIC_SWATCHES, FABRIC_SWATCH_ENTRIES, PALETTES, getPalette, swatchName } from '@/assets/palettes';

const HEX = /^#[0-9a-f]{6}$/;
const REFERENCE = ['#70213f', '#233c62', '#273e31', '#b34d36', '#d3a12e', '#702b82', '#c66c80', '#222024', '#e5cda6', '#f3e8d6'];
// The Nilaya Creative client palette (docs/DESIGN_SYSTEM.md), reproduced exactly with the client's own count.
const EARTH = ['#f2d2b6', '#e8c1a0', '#d9a679', '#c96a4a', '#a6543a', '#8c4a2f', '#b7412e', '#6e3b2c', '#4a2c24'];
const CLIENT = { 'nilaya-earth': EARTH, 'midnight-line': ['#0a0a0a', '#1c1c1e', '#3a3a3c', '#b0b0b0', '#edeae3'] };
const LOGO_TERRACOTTA = '#b05c37';

describe('palettes', () => {
  it('has one palette per lookbook look', () => {
    const sources = PALETTES.filter((p) => p.source).map((p) => p.source);
    expect(sources.sort()).toEqual(Array.from({ length: 10 }, (_, i) => `look-${String(i + 1).padStart(2, '0')}`));
  });

  it('includes the classic dye palettes', () => {
    ['indigo-madder-ajrakh', 'alizarin-black-kalamkari', 'natural-ochre', 'temple-gold'].forEach((id) => expect(getPalette(id), id).not.toBeNull());
    expect(getPalette('neon')).toBeNull();
  });

  it('leads with the Nilaya Creative earth and Midnight line stories, colour for colour', () => {
    expect(PALETTES.slice(0, 2).map((p) => p.id)).toEqual(['nilaya-earth', 'midnight-line']);
    for (const [id, colors] of Object.entries(CLIENT)) {
      const palette = getPalette(id);
      expect(palette.colors).toEqual(colors);
      expect(palette.source).toBeUndefined();
    }
    expect(getPalette('nilaya-earth').name).toBe('Nilaya earth');
    expect(getPalette('midnight-line').name).toBe('Midnight line');
  });

  it('never uses the logo terracotta, which is reserved for the Nilaya Creative mark', () => {
    PALETTES.forEach((p) => expect(p.colors, p.id).not.toContain(LOGO_TERRACOTTA));
    expect(FABRIC_SWATCHES).not.toContain(LOGO_TERRACOTTA);
  });

  it.each(PALETTES.filter((p) => !CLIENT[p.id]).map((p) => [p.id, p]))('%s has 6–10 colours', (id, palette) => {
    expect(palette.colors.length).toBeGreaterThanOrEqual(6);
    expect(palette.colors.length).toBeLessThanOrEqual(10);
  });

  it.each(PALETTES.map((p) => [p.id, p]))('%s has unique lowercase hex colours and copy', (id, palette) => {
    expect(palette.colors.length).toBeGreaterThanOrEqual(5);
    palette.colors.forEach((c) => expect(c).toMatch(HEX));
    expect(new Set(palette.colors).size).toBe(palette.colors.length);
    expect(palette.name.length).toBeGreaterThan(3);
    expect(palette.description.length).toBeGreaterThan(20);
  });

  it('has unique palette ids and frozen data', () => {
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(PALETTES.length);
    expect(Object.isFrozen(PALETTES)).toBe(true);
    expect(Object.isFrozen(PALETTES[0].colors)).toBe(true);
  });
});

describe('fabric swatches', () => {
  it('start with the ten reference swatches and add at least fourteen more', () => {
    expect(FABRIC_SWATCHES.slice(0, 10)).toEqual(REFERENCE);
    expect(FABRIC_SWATCHES.length).toBeGreaterThanOrEqual(24);
    FABRIC_SWATCHES.forEach((c) => expect(c).toMatch(HEX));
    expect(new Set(FABRIC_SWATCHES).size).toBe(FABRIC_SWATCHES.length);
  });

  it('include the Nilaya Creative earth colours, named', () => {
    EARTH.forEach((c) => expect(FABRIC_SWATCHES).toContain(c));
    expect(swatchName('#C96A4A')).toBe('Nilaya terracotta');
    expect(swatchName('#4a2c24')).toBe('Deep earth');
  });

  it('names every swatch', () => {
    expect(FABRIC_SWATCH_ENTRIES.map((s) => s.color)).toEqual([...FABRIC_SWATCHES]);
    expect(new Set(FABRIC_SWATCH_ENTRIES.map((s) => s.id)).size).toBe(FABRIC_SWATCH_ENTRIES.length);
    expect(swatchName('#70213F')).toBe('Wine');
    expect(swatchName('#123456')).toBeNull();
    expect(swatchName(undefined)).toBeNull();
  });
});
