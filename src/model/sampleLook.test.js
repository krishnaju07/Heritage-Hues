import { describe, expect, it, vi } from 'vitest';
import { createProjectFromSampleLook } from './design.js';

vi.mock('@/assets/garments', () => import('./__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('./__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('./__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('./__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('./__fixtures__/textures.js'));

/** Shaped like a lookbook studio extra: no number, fabric list, details or season. */
const studioExtra = {
  id: 'archive-09-saree',
  title: 'Paisley Border Saree',
  description: 'A violet field above a deep paisley border.',
  remix: {
    garmentId: 'kurta',
    name: 'Paisley Border Saree',
    design: {
      regions: { 'front-body': { color: '#4b2a6e' } },
      look: {
        description: 'A violet field above a deep paisley border.',
        fabric: 'Silk',
        details: 'Paisley border\nTonal ogee field',
        season: 'festive',
        notes: 'Inspired by Print Archive 09, Hues Collection 1.',
      },
    },
  },
};

const sampleLook = {
  number: '03',
  title: 'Indigo Dusk',
  description: 'Deep indigo with madder borders.',
  fabric: ['Ajrakh cotton', 'Silk lining'],
  details: ['Mandarin collar', 'Side slits'],
  season: 'autumn-winter',
  remix: { garmentId: 'kurta', name: 'Indigo Dusk', design: {} },
};

describe('createProjectFromSampleLook look details', () => {
  it('a studio extra keeps the look details authored with its design', () => {
    const project = createProjectFromSampleLook(studioExtra);
    expect(project.look).toEqual(studioExtra.remix.design.look);
    expect(project.name).toBe('Paisley Border Saree');
    expect(project.regions['front-body'].color).toBe('#4b2a6e');
  });

  it('a look without authored details derives them, with a provenance note', () => {
    expect(createProjectFromSampleLook(sampleLook).look).toEqual({
      description: 'Deep indigo with madder borders.',
      fabric: 'Ajrakh cotton · Silk lining',
      details: 'Mandarin collar\nSide slits',
      season: 'autumn-winter',
      notes: 'Remixed from Look 03, Indigo Dusk.',
    });
  });

  it('filled authored fields win; empty or invalid ones fall back field by field', () => {
    const look = {
      ...sampleLook,
      remix: {
        ...sampleLook.remix,
        design: {
          look: {
            fabric: '   ',
            season: 'not-a-season',
            notes: 'Remixed from Look 03, Indigo Dusk, by the studio.',
          },
        },
      },
    };
    expect(createProjectFromSampleLook(look).look).toEqual({
      description: 'Deep indigo with madder borders.',
      fabric: 'Ajrakh cotton · Silk lining',
      details: 'Mandarin collar\nSide slits',
      season: 'autumn-winter',
      notes: 'Remixed from Look 03, Indigo Dusk, by the studio.',
    });
  });

  it('with nothing to derive from or authored, the fields stay empty', () => {
    const bare = { remix: { garmentId: 'kurta', design: {} } };
    expect(createProjectFromSampleLook(bare).look).toEqual({
      description: '',
      fabric: '',
      details: '',
      season: null,
      notes: '',
    });
  });
});
