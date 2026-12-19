import { describe, expect, it, vi } from 'vitest';
import {
  createProject,
  createProjectFromDesign,
  createProjectFromSampleLook,
  validateProject,
} from '@/model';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS } from './index.js';

/*
 * The remix designs, run through the real model code (createProjectFromSampleLook,
 * validateProject) with contract-shaped catalogues, so this checks the data against
 * docs/ARCHITECTURE.md itself rather than against whatever the catalogue modules ship today.
 */
vi.mock('@/assets/garments', () => import('./catalog.fixture.js'));
vi.mock('@/assets/motifs', () => import('./catalog.fixture.js'));
vi.mock('@/assets/borders', () => import('./catalog.fixture.js'));
vi.mock('@/assets/prints', () => import('./catalog.fixture.js'));
vi.mock('@/assets/textures', () => import('./catalog.fixture.js'));

const LOSSY_ISSUE = /dropped|unknown|regenerated|invalid|capped|truncated|unsafe/;
const plain = (value) => JSON.parse(JSON.stringify(value));

const cases = [
  ...SAMPLE_COLLECTION.looks.map((look) => [
    `look ${look.number}`,
    look.remix,
    () => createProjectFromSampleLook(look),
  ]),
  ...STUDIO_EXTRAS.map((extra) => [
    extra.id,
    extra.remix,
    () =>
      createProjectFromDesign({
        garmentId: extra.remix.garmentId,
        name: extra.remix.name,
        design: extra.remix.design,
      }),
  ]),
];

describe('remix designs survive model validation intact', () => {
  it.each(cases)('%s: validateProject reports no lossy repair', (_, remix) => {
    const base = createProject({ garmentId: remix.garmentId, name: remix.name });
    const { design } = remix;
    const result = validateProject(plain({ ...base, ...design }));
    expect(result.ok).toBe(true);
    expect(result.issues.filter((issue) => LOSSY_ISSUE.test(issue))).toEqual([]);
  });

  it.each(cases)(
    '%s: the remixed project keeps every region, border and motif',
    (_, remix, open) => {
      const project = open();
      const { design } = remix;
      expect(project.garmentId).toBe(remix.garmentId);
      expect(project.name).toBe(remix.name);
      expect(project.palette).toEqual(design.palette);
      expect(project.fabric).toEqual(design.fabric);
      // Complete styles in the design come back unchanged (ids, sources, every number).
      expect(project.regions).toEqual(design.regions);
      for (const [slotId, style] of Object.entries(design.borders)) {
        if (style.visible) expect(project.borders[slotId], slotId).toEqual(style);
        else expect(project.borders[slotId].visible, slotId).toBe(false);
      }
      expect(project.motifs).toEqual(design.motifs);
      expect(project.look.description.length).toBeGreaterThan(40);
      // And the result is a stable, valid document.
      const again = validateProject(plain(project));
      expect(again.ok).toBe(true);
      expect(again.issues).toEqual([]);
    },
  );

  it('a remixed look carries its season and provenance', () => {
    const project = createProjectFromSampleLook(SAMPLE_COLLECTION.looks[5]);
    expect(project.look.season).toBe('festive');
    expect(project.look.notes).toContain('Look 06');
  });
});
