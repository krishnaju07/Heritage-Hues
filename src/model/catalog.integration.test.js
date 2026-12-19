/*
 * Integration with the real catalogue: every garment, motif, preset and
 * lookbook remix must survive the model untouched (nothing dropped as
 * "unknown", every document valid). A failure here points at a data mismatch
 * between the asset modules and the contract.
 */
import { describe, expect, it, vi } from 'vitest';
import { GARMENTS, getGarment } from '@/assets/garments';
import { MOTIFS } from '@/assets/motifs';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS } from '@/assets/lookbook';
import { FABRIC_DEFAULT } from '@/constants';
import { createProjectFromSampleLook } from './design.js';
import { createMotifInstance, createProject } from './factories.js';
import { applyBorderPreset, applyPrintPreset } from './operations.js';
import { lookupBorderPreset, lookupPrintPreset, lookupTexture } from './catalog.js';
import { validateProject } from './validate.js';

// Catalogue modules still being built fall back to the small fixtures; real modules always win.
vi.mock('@/assets/prints', async (importOriginal) => {
  const real = await importOriginal();
  return typeof real.getPrintPreset === 'function' ? real : import('./__fixtures__/prints.js');
});
vi.mock('@/assets/borders', async (importOriginal) => {
  const real = await importOriginal();
  return typeof real.getBorderPreset === 'function' ? real : import('./__fixtures__/borders.js');
});
vi.mock('@/assets/textures', async (importOriginal) => {
  const real = await importOriginal();
  return typeof real.getTexture === 'function' ? real : import('./__fixtures__/textures.js');
});

const { PRINT_PRESETS } = await import('@/assets/prints');
const { BORDER_PRESETS } = await import('@/assets/borders');
const { TEXTURES } = await import('@/assets/textures');

const roundTrip = (value) => JSON.parse(JSON.stringify(value));
const count = (list) => (Array.isArray(list) ? list.length : 0);
const sourceIssues = (issues) =>
  issues.filter((i) => /source|unknown key|not an object|capped|truncated/.test(i));

describe('garments', () => {
  it.each(GARMENTS.map((g) => [g.id, g]))(
    '%s: defaults survive and the project validates',
    (_id, garment) => {
      const project = createProject({ garmentId: garment.id });
      expect(Object.keys(project.regions)).toEqual(garment.regions.map((r) => r.id));
      expect(Object.keys(project.borders)).toEqual(garment.borders.map((b) => b.id));
      for (const [id, partial] of Object.entries(garment.defaults?.regions ?? {})) {
        expect(Object.hasOwn(project.regions, id), `default for unknown region ${id}`).toBe(true);
        if (Array.isArray(partial.prints))
          expect(project.regions[id].prints, `prints of ${id}`).toHaveLength(partial.prints.length);
      }
      for (const [id, partial] of Object.entries(garment.defaults?.borders ?? {})) {
        expect(Object.hasOwn(project.borders, id), `default for unknown slot ${id}`).toBe(true);
        if (Array.isArray(partial.layers))
          expect(project.borders[id].layers, `layers of ${id}`).toHaveLength(partial.layers.length);
      }
      const { ok, issues } = validateProject(roundTrip(project));
      expect(ok).toBe(true);
      expect(issues).toEqual([]);
    },
  );
});

describe('motifs, presets, textures', () => {
  it('every library motif can be placed', () => {
    for (const motif of MOTIFS) {
      const instance = createMotifInstance({ source: { kind: 'motif', motifId: motif.id } });
      expect(instance.source.motifId).toBe(motif.id);
      expect(instance.name).toBe(motif.name);
    }
  });

  it('the default fabric texture exists', () => {
    expect(lookupTexture(FABRIC_DEFAULT.textureId)).not.toBeNull();
    for (const texture of TEXTURES) expect(lookupTexture(texture.id)).not.toBeNull();
  });

  it('every print preset applies with all its layers', () => {
    const project = createProject({ garmentId: GARMENTS[0].id });
    const regionId = GARMENTS[0].regions[0].id;
    for (const preset of PRINT_PRESETS) {
      if (preset.prints.some((l) => l.source?.motifId === 'missing-motif')) continue; // fixture's deliberate bad layer
      expect(lookupPrintPreset(preset.id)).toBe(preset);
      const next = applyPrintPreset(project, regionId, preset.id);
      expect(next.regions[regionId].prints, preset.id).toHaveLength(
        Math.min(4, preset.prints.length),
      );
    }
  });

  it('every border preset applies with all its layers', () => {
    const project = createProject({ garmentId: GARMENTS[0].id });
    const slotId = GARMENTS[0].borders[0].id;
    for (const preset of BORDER_PRESETS) {
      expect(lookupBorderPreset(preset.id)).toBe(preset);
      const next = applyBorderPreset(project, slotId, preset.id);
      expect(next.borders[slotId].layers, preset.id).toHaveLength(
        Math.min(4, preset.style.layers.length),
      );
      expect(next.borders[slotId].visible).toBe(true);
    }
  });
});

describe('lookbook remixes', () => {
  const remixes = [
    ...SAMPLE_COLLECTION.looks.map((l) => [`look ${l.number}`, l]),
    ...STUDIO_EXTRAS.map((e) => [e.id, e]),
  ];

  it('every remix uses a garment that exists', () => {
    const missing = remixes
      .filter(([, look]) => !getGarment(look.remix.garmentId))
      .map(([name, look]) => `${name}: ${look.remix.garmentId}`);
    expect(missing).toEqual([]);
  });

  it.each(remixes.filter(([, look]) => getGarment(look.remix.garmentId)))(
    '%s remixes without losing anything',
    (_name, look) => {
      const project = createProjectFromSampleLook(look);
      const { design } = look.remix;
      expect(project.garmentId).toBe(look.remix.garmentId);
      for (const [id, partial] of Object.entries(design.regions ?? {})) {
        expect(Object.hasOwn(project.regions, id), `unknown region ${id}`).toBe(true);
        if (Array.isArray(partial.prints))
          expect(project.regions[id].prints, `prints of ${id}`).toHaveLength(
            Math.min(4, count(partial.prints)),
          );
      }
      for (const [id, partial] of Object.entries(design.borders ?? {})) {
        expect(Object.hasOwn(project.borders, id), `unknown slot ${id}`).toBe(true);
        if (Array.isArray(partial.layers))
          expect(project.borders[id].layers, `layers of ${id}`).toHaveLength(
            Math.min(4, count(partial.layers)),
          );
      }
      expect(project.motifs.front).toHaveLength(count(design.motifs?.front));
      expect(project.motifs.back).toHaveLength(count(design.motifs?.back));
      if (design.fabric?.textureId) expect(project.fabric.textureId).toBe(design.fabric.textureId);
      const { ok, issues } = validateProject(roundTrip(project));
      expect(ok).toBe(true);
      expect(sourceIssues(issues)).toEqual([]);
    },
  );
});
