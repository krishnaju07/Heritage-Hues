import { describe, expect, it } from 'vitest';
import { getGarment } from '@/assets/garments';
import { getMotif } from '@/assets/motifs';
import { getBorderPreset } from '@/assets/borders';
import { getPrintPreset } from '@/assets/prints';
import { getTexture } from '@/assets/textures';
import { createProjectFromDesign, createProjectFromSampleLook, validateProject } from '@/model';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS } from './index.js';

/*
 * The remixes against the catalogues as actually shipped (no mocks): every id resolves, and
 * each remix opens on its real garment with nothing lost.
 */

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

function sourcesOf(design) {
  return [
    ...Object.values(design.regions).flatMap((region) =>
      region.prints.map((layer) => layer.source),
    ),
    ...Object.values(design.borders).flatMap((style) =>
      (style.layers ?? []).map((layer) => layer.source),
    ),
    ...[...design.motifs.front, ...design.motifs.back].map((instance) => instance.source),
  ];
}

describe('remix designs against the shipped catalogues', () => {
  it.each(cases)('%s references only ids the catalogues ship', (_, remix) => {
    const { design } = remix;
    const garment = getGarment(remix.garmentId);
    expect(garment).not.toBeNull();
    const regionIds = garment.regions.map((r) => r.id);
    const slotIds = garment.borders.map((b) => b.id);
    Object.keys(design.regions).forEach((id) => expect(regionIds, id).toContain(id));
    Object.keys(design.borders).forEach((id) => expect(slotIds, id).toContain(id));
    sourcesOf(design).forEach((source) =>
      expect(getMotif(source.motifId), source.motifId).not.toBeNull(),
    );
    Object.values(design.borders)
      .filter((style) => style.presetId)
      .forEach((style) => expect(getBorderPreset(style.presetId), style.presetId).not.toBeNull());
    if (remix.printPresetId) expect(getPrintPreset(remix.printPresetId)).not.toBeNull();
    expect(getTexture(design.fabric.textureId)).not.toBeNull();
  });

  it.each(cases)('%s opens on its garment with every layer intact', (_, remix, open) => {
    const project = open();
    const { design } = remix;
    for (const [id, style] of Object.entries(design.regions))
      expect(project.regions[id], id).toEqual(style);
    for (const [id, style] of Object.entries(design.borders)) {
      if (style.visible) expect(project.borders[id], id).toEqual(style);
      else expect(project.borders[id].visible, id).toBe(false);
    }
    expect(project.motifs).toEqual(design.motifs);
    expect(project.fabric).toEqual(design.fabric);
    const again = validateProject(plain(project));
    expect(again.ok).toBe(true);
    expect(again.issues).toEqual([]);
  });

  it('the archive patterns point at the shipped archive presets', () => {
    for (const pattern of SAMPLE_COLLECTION.archive) {
      expect(getPrintPreset(pattern.printPresetId)?.archiveNumber, pattern.number).toBe(
        pattern.number,
      );
    }
  });
});
