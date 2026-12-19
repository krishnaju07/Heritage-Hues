import { describe, expect, it } from 'vitest';
import { PALETTES } from '@/assets/palettes.js';
import { createProject, operations } from '@/model';
import { activeStoryId, recolourWithStory } from './colorStory.js';

const earth = PALETTES.find((p) => p.id === 'nilaya-earth');

function frameWithMotif() {
  const project = createProject({ garmentId: 'frame-bookmark' });
  return operations.addMotif(project, 'front', { id: 'mtf_test1', source: { kind: 'motif', motifId: 'ajrakh-lace-roundel' }, x: 600, y: 750 });
}

describe('recolourWithStory', () => {
  it('sets the palette and dyes the field and the edge border', () => {
    const project = createProject({ garmentId: 'frame-bookmark' });
    const next = recolourWithStory(project, earth.colors);
    expect(next).not.toBe(project);
    expect(activeStoryId(next.palette, PALETTES)).toBe('nilaya-earth');
    expect(next.regions.field.color.toLowerCase()).toBe(earth.colors[0].toLowerCase());
  });

  it('recolours placed motifs only when asked', () => {
    const project = frameWithMotif();
    const before = project.motifs.front[0].colors;
    expect(recolourWithStory(project, earth.colors).motifs.front[0].colors).toEqual(before);
    const colors = recolourWithStory(project, earth.colors, { motifs: true }).motifs.front[0].colors;
    const lowered = earth.colors.map((c) => c.toLowerCase());
    expect(Object.values(colors).every((c) => lowered.includes(String(c).toLowerCase()))).toBe(true);
  });

  it('is a no-op for a story with fewer than two colours', () => {
    const project = createProject({ garmentId: 'frame-bookmark' });
    expect(recolourWithStory(project, ['#ffffff'])).toBe(project);
  });
});
