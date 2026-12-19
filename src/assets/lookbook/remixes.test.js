import { describe, expect, it } from 'vitest';
import { BLEND_IDS, BORDER_ARRANGEMENTS, CAPS, COLOR_SLOTS, LIMITS, REPEAT_IDS } from '@/constants';
import { isValidId } from '@/utils';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS, getSampleLook } from './index.js';
import {
  CONTRACT_ARCHIVE_PRESET_IDS,
  CONTRACT_BORDER_PRESET_IDS,
  CONTRACT_GARMENTS,
  CONTRACT_MOTIF_IDS,
  CONTRACT_TEXTURE_IDS,
} from './contract.fixture.js';

const HEX = /^#[0-9a-f]{6}$/;
const within = (value, limit) =>
  typeof value === 'number' && value >= limit.min && value <= limit.max;
const remixes = [
  ...SAMPLE_COLLECTION.looks.map((look) => [`look ${look.number}`, look.remix]),
  ...STUDIO_EXTRAS.map((extra) => [extra.id, extra.remix]),
];

function expectSource(source, where) {
  expect(source.kind, where).toBe('motif');
  expect(CONTRACT_MOTIF_IDS, `${where}: ${source.motifId}`).toContain(source.motifId);
}

function expectSlotColors(colors, where) {
  for (const [slot, color] of Object.entries(colors)) {
    expect(COLOR_SLOTS, where).toContain(slot);
    expect(color, where).toMatch(HEX);
  }
}

function expectPrintLayer(layer, where) {
  expectSource(layer.source, where);
  expectSlotColors(layer.colors, where);
  expect(REPEAT_IDS, where).toContain(layer.repeat);
  expect(BLEND_IDS, where).toContain(layer.blend);
  expect(within(layer.size, LIMITS.printSize), `${where} size`).toBe(true);
  expect(
    within(layer.spacingX, LIMITS.printSpacing) && within(layer.spacingY, LIMITS.printSpacing),
    `${where} spacing`,
  ).toBe(true);
  expect(
    within(layer.rotation, LIMITS.printRotation) && within(layer.angle, LIMITS.printAngle),
    where,
  ).toBe(true);
  expect(
    within(layer.offsetX, LIMITS.printOffset) && within(layer.offsetY, LIMITS.printOffset),
    where,
  ).toBe(true);
  expect(within(layer.opacity, LIMITS.opacity), where).toBe(true);
  expect(
    within(layer.scatter.density, LIMITS.scatterDensity) &&
      within(layer.scatter.jitter, LIMITS.scatterJitter),
    where,
  ).toBe(true);
  expect(
    within(layer.radial.count, LIMITS.radialCount) &&
      within(layer.radial.rings, LIMITS.radialRings),
    where,
  ).toBe(true);
}

function expectBorder(style, where) {
  if (!style.visible) return;
  expect(within(style.width, LIMITS.borderWidth), `${where} width`).toBe(true);
  expect(style.background === null || HEX.test(style.background), where).toBe(true);
  for (const line of [style.lines.outer, style.lines.inner]) {
    expect(line.color, where).toMatch(HEX);
    expect(
      within(line.width, LIMITS.borderLineWidth) && within(line.inset, LIMITS.borderLineInset),
      where,
    ).toBe(true);
  }
  expect(style.layers.length, where).toBeLessThanOrEqual(CAPS.borderLayers);
  for (const layer of style.layers) {
    expectSource(layer.source, where);
    expectSlotColors(layer.colors, where);
    expect(['motif', 'strip'], where).toContain(layer.mode);
    expect(
      BORDER_ARRANGEMENTS.map((a) => a.id),
      where,
    ).toContain(layer.arrangement);
    expect(
      within(layer.size, LIMITS.borderMotifSize) &&
        within(layer.spacing, LIMITS.borderMotifSpacing),
      where,
    ).toBe(true);
    expect(within(layer.offset, LIMITS.borderMotifOffset), where).toBe(true);
  }
  if (style.presetId !== null) expect(CONTRACT_BORDER_PRESET_IDS, where).toContain(style.presetId);
}

/** Every id in a design (print layers, border layers, placed motifs). */
function collectIds(design) {
  const regionIds = Object.values(design.regions).flatMap((r) => r.prints.map((p) => p.id));
  const borderIds = Object.values(design.borders).flatMap((b) => (b.layers ?? []).map((l) => l.id));
  const motifIds = [...design.motifs.front, ...design.motifs.back].map((m) => m.id);
  return [...regionIds, ...borderIds, ...motifIds];
}

describe('remix designs use only contract ids and in-range values', () => {
  it.each(remixes)('%s', (where, remix) => {
    const garment = CONTRACT_GARMENTS[remix.garmentId];
    expect(garment, `${where}: garment ${remix.garmentId}`).toBeDefined();
    const { design } = remix;

    expect(design.palette.length).toBeGreaterThanOrEqual(6);
    expect(design.palette.length).toBeLessThanOrEqual(CAPS.paletteSize);
    design.palette.forEach((color) => expect(color).toMatch(HEX));

    // Every region and slot of the garment is specified, so garment defaults cannot leak in.
    expect(Object.keys(design.regions).sort()).toEqual([...garment.regions].sort());
    expect(Object.keys(design.borders).sort()).toEqual([...garment.borders].sort());

    for (const [regionId, region] of Object.entries(design.regions)) {
      const at = `${where} ${regionId}`;
      expect(region.color, at).toMatch(HEX);
      expect(within(region.opacity, LIMITS.regionOpacity), at).toBe(true);
      expect(region.prints.length, at).toBeLessThanOrEqual(CAPS.printLayersPerRegion);
      region.prints.forEach((layer) => expectPrintLayer(layer, at));
    }
    Object.entries(design.borders).forEach(([slotId, style]) =>
      expectBorder(style, `${where} ${slotId}`),
    );

    for (const instance of [...design.motifs.front, ...design.motifs.back]) {
      const at = `${where} ${instance.id}`;
      expectSource(instance.source, at);
      expectSlotColors(instance.colors, at);
      expect(
        within(instance.width, LIMITS.motifSize) && within(instance.height, LIMITS.motifSize),
        at,
      ).toBe(true);
      expect(
        instance.clip === 'garment' ||
          instance.clip === 'none' ||
          garment.regions.includes(instance.clip),
        at,
      ).toBe(true);
      expect(instance.groupId === null || isValidId(instance.groupId), at).toBe(true);
    }

    const ids = collectIds(design);
    expect(new Set(ids).size, `${where}: duplicate ids`).toBe(ids.length);
    ids.forEach((id) => expect(isValidId(id), id).toBe(true));

    expect(CONTRACT_TEXTURE_IDS).toContain(design.fabric.textureId);
    expect(within(design.fabric.intensity, LIMITS.textureIntensity)).toBe(true);
    if (remix.printPresetId !== null)
      expect(CONTRACT_ARCHIVE_PRESET_IDS).toContain(remix.printPresetId);
    expect(design.look.notes.length).toBeGreaterThan(20);
  });
});

describe('remix designs are faithful to their looks', () => {
  it('maps each look to the agreed garment', () => {
    expect(SAMPLE_COLLECTION.looks.map((l) => l.remix.garmentId)).toEqual([
      'blouse',
      'jumpsuit',
      'blazer',
      'maxi-dress',
      'shirt',
      'jacket',
      'maxi-dress',
      'kurta',
      'lehenga',
      'kurta',
    ]);
  });

  it('look 01 has a printed cape with a medallion border', () => {
    const { design } = getSampleLook('01').remix;
    expect(design.regions.cape.prints.length).toBeGreaterThan(0);
    expect(design.borders['cape-border']).toMatchObject({
      visible: true,
      presetId: 'ajrakh-star-band',
    });
  });

  it('look 04 has a crimson lattice yoke', () => {
    const { yoke } = getSampleLook('04').remix.design.regions;
    expect(yoke.color).toBe('#d01f4c');
    expect(yoke.prints[0].source.motifId).toBe('geometric-diamond-lattice');
  });

  it('look 06 carries paisley front-edge and hem borders', () => {
    const { borders } = getSampleLook('06').remix.design;
    expect(borders['front-edge-border'].visible).toBe(true);
    expect(borders['front-edge-border'].layers.map((l) => l.source.motifId)).toContain(
      'paisley-mughal',
    );
    expect(borders['hem-border'].visible).toBe(true);
  });

  it('look 07 has a sheer yoke through region opacity', () => {
    const { yoke, skirt } = getSampleLook('07').remix.design.regions;
    expect(yoke.opacity).toBeLessThan(0.6);
    expect(yoke.opacity).toBeGreaterThanOrEqual(LIMITS.regionOpacity.min);
    expect(skirt.opacity).toBe(1);
  });

  it('look 09 uses the mango leaf buti on maroon', () => {
    const { skirt } = getSampleLook('09').remix.design.regions;
    expect(skirt.color).toBe('#742019');
    expect(skirt.prints[0].source.motifId).toBe('kalamkari-mango-leaf');
  });

  it('look 10 places its embroidery as grouped motifs on the front', () => {
    const { motifs, regions } = getSampleLook('10').remix.design;
    expect(motifs.front.length).toBeGreaterThanOrEqual(4);
    expect(new Set(motifs.front.map((m) => m.groupId)).size).toBe(1);
    expect(motifs.front.every((m) => m.clip === 'front-body')).toBe(true);
    expect(regions['front-body'].prints).toEqual([]);
  });
});
