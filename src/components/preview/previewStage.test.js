import { describe, expect, it } from 'vitest';
import { projectForPreview } from './previewStage.js';

const project = (stage) => ({ id: 'prj_test0001', updatedAt: '2026-12-19T00:00:00.000Z', stage });

describe('projectForPreview', () => {
  it('moves a design on the default ivory stage to the charcoal stage in the dark theme', () => {
    const input = project({ background: 'ivory', color: null, shadow: true });
    const shown = projectForPreview(input, { theme: 'dark' });
    expect(shown.stage).toEqual({ background: 'charcoal', color: null, shadow: true });
    expect(input.stage.background).toBe('ivory');
  });

  it('treats a missing stage as the default', () => {
    expect(projectForPreview(project(undefined), { theme: 'dark' }).stage.background).toBe('charcoal');
  });

  it('keeps stages the designer picked', () => {
    for (const background of ['stone', 'sand', 'charcoal', 'custom', 'transparent']) {
      const input = project({ background, color: '#336699' });
      expect(projectForPreview(input, { theme: 'dark' })).toBe(input);
    }
  });

  it('changes nothing in the light theme', () => {
    const input = project({ background: 'ivory' });
    expect(projectForPreview(input, { theme: 'light' })).toBe(input);
  });

  it("shows the design's own stage when asked", () => {
    const input = project({ background: 'ivory' });
    expect(projectForPreview(input, { theme: 'dark', stage: 'design' })).toBe(input);
  });

  it('passes a missing project through', () => {
    expect(projectForPreview(null, { theme: 'dark' })).toBeNull();
  });
});
