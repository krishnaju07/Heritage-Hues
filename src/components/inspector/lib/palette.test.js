import { describe, expect, it } from 'vitest';
import { planColorStory, rankByContrast, slotColorsFor, uniqueColors } from './palette.js';

// Relative-luminance contrast (WCAG 2), enough to rank colours in tests.
const channel = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const STORY = ['#c2185b', '#f4e9d8', '#1f1a17', '#d9a441', '#2e5e4e', '#7a3b69'];

const garment = {
  regions: [
    { id: 'front', group: 'body' },
    { id: 'left-sleeve', group: 'sleeves' },
    { id: 'cape', group: 'drape' },
    { id: 'cuffs', group: 'trims' },
  ],
  borders: [{ id: 'hem-border' }, { id: 'cape-border' }],
};

const project = {
  regions: {
    front: { prints: [{ id: 'lyr_a' }, { id: 'lyr_b' }] },
    cape: { prints: [] },
  },
  borders: {
    'hem-border': { background: '#ffffff', layers: [{ id: 'bl_1' }] },
    'cape-border': { background: null, layers: [] },
  },
};

describe('uniqueColors', () => {
  it('lower-cases, de-duplicates and caps', () => {
    expect(uniqueColors(['#AAA', '#aaa', '#bbb', null, '#ccc'], 2)).toEqual(['#aaa', '#bbb']);
  });
});

describe('rankByContrast', () => {
  it('orders strongest contrast first', () => {
    expect(rankByContrast('#ffffff', ['#eeeeee', '#000000', '#777777'], contrast)).toEqual([
      '#000000',
      '#777777',
      '#eeeeee',
    ]);
  });
});

describe('slotColorsFor', () => {
  it('uses the most legible colour as ink and never the ground', () => {
    const slots = slotColorsFor('#f4e9d8', STORY, 0, contrast);
    expect(slots.ink).toBe('#1f1a17');
    expect(Object.values(slots)).not.toContain('#f4e9d8');
  });

  it('rotates fills for later layers', () => {
    const first = slotColorsFor('#c2185b', STORY, 0, contrast);
    const second = slotColorsFor('#c2185b', STORY, 1, contrast);
    expect(second.primary).toBe(first.secondary);
    expect(second.ink).toBe(first.ink);
  });
});

describe('planColorStory', () => {
  const plan = planColorStory({ garment, project, colors: STORY, contrast, cap: 12 });

  it('dyes body and sleeves with the lead colour, drapes with the second', () => {
    const byId = Object.fromEntries(plan.regions.map((r) => [r.regionId, r.color]));
    expect(byId.front).toBe('#c2185b');
    expect(byId['left-sleeve']).toBe('#c2185b');
    expect(byId.cape).toBe('#f4e9d8');
  });

  it('gives trims the colour with the strongest contrast to the lead', () => {
    const cuffs = plan.regions.find((r) => r.regionId === 'cuffs');
    expect(cuffs.color).toBe(rankByContrast('#c2185b', STORY.slice(1), contrast)[0]);
  });

  it('recolours every existing print layer', () => {
    const front = plan.regions.find((r) => r.regionId === 'front');
    expect(front.prints.map((p) => p.layerId)).toEqual(['lyr_a', 'lyr_b']);
    expect(Object.keys(front.prints[0].colors).sort()).toEqual(['accent', 'ink', 'primary', 'secondary']);
  });

  it('keeps transparent border grounds transparent', () => {
    const hem = plan.borders.find((b) => b.slotId === 'hem-border');
    const cape = plan.borders.find((b) => b.slotId === 'cape-border');
    expect(hem.background).not.toBeNull();
    expect(cape.background).toBeNull();
    expect(hem.layers).toHaveLength(1);
    expect(hem.lineColors.outer).not.toBe(hem.background);
  });

  it('stores the story as the project palette', () => {
    expect(plan.palette).toEqual(STORY);
  });

  it('refuses stories with fewer than two colours', () => {
    expect(planColorStory({ garment, project, colors: ['#111111', '#111111'], contrast })).toBeNull();
  });
});
