import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/utils';
import {
  applyDesign,
  createOriginalProject,
  createProjectFromDesign,
  createProjectFromSampleLook,
} from './design.js';
import { createProject } from './factories.js';
import * as ops from './operations.js';
import {
  canAddMotifs,
  expandToGroups,
  findMotif,
  getBorderLayer,
  getBorderStyle,
  getMotifsByIds,
  getPrintLayer,
  getRegionStyle,
  getViewMotifs,
  listUsedAssetIds,
  listUsedSources,
} from './selectors.js';

vi.mock('@/assets/garments', () => import('./__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('./__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('./__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('./__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('./__fixtures__/textures.js'));

const asset = { kind: 'asset', assetId: 'ast_upload01' };

function sample() {
  let project = createProject({ garmentId: 'kurta' });
  project = ops.addMotif(project, 'front', { id: 'mtf_front01', source: asset });
  project = ops.addMotif(project, 'front', {
    id: 'mtf_front02',
    source: { kind: 'motif', motifId: 'kalamkari-peacock' },
  });
  project = ops.addMotif(project, 'back', { id: 'mtf_back001', source: asset });
  return ops.groupMotifs(project, 'front', ['mtf_front01', 'mtf_front02'], {
    groupId: 'grp_pair01',
  });
}

describe('selectors', () => {
  it('reads regions, borders, layers and motifs', () => {
    const project = sample();
    expect(getRegionStyle(project, 'collar')).toBe(project.regions.collar);
    expect(getRegionStyle(project, 'constructor')).toBeNull();
    expect(getRegionStyle(null, 'collar')).toBeNull();
    expect(getBorderStyle(project, 'bottom-border')).toBe(project.borders['bottom-border']);
    expect(getBorderStyle(project, 'hasOwnProperty')).toBeNull();
    const layer = project.regions['front-body'].prints[0];
    expect(getPrintLayer(project, 'front-body', layer.id)).toBe(layer);
    const borderLayer = project.borders['bottom-border'].layers[0];
    expect(getBorderLayer(project, 'bottom-border', borderLayer.id)).toBe(borderLayer);
    expect(getViewMotifs(project, 'front')).toBe(project.motifs.front);
    expect(getViewMotifs(project, 'side')).toBe(getViewMotifs(null, 'front'));
    expect(findMotif(project, 'mtf_back001')).toMatchObject({ view: 'back', index: 0 });
    expect(findMotif(project, 'mtf_none00')).toBeNull();
    expect(getMotifsByIds(project, 'front', ['mtf_front02']).map((m) => m.id)).toEqual([
      'mtf_front02',
    ]);
  });

  it('expands selections to whole groups and checks capacity', () => {
    const project = sample();
    expect(expandToGroups(project, 'front', ['mtf_front02'])).toEqual([
      'mtf_front01',
      'mtf_front02',
    ]);
    expect(expandToGroups(project, 'front', 'bad')).toEqual([]);
    expect(canAddMotifs(project, 'front', 1)).toBe(true);
    expect(canAddMotifs(project, 'front', 199)).toBe(false);
    expect(canAddMotifs(project, 'side', 1)).toBe(false);
  });

  it('lists distinct used sources and asset ids', () => {
    const project = sample();
    expect(listUsedSources(project)).toEqual([
      { kind: 'motif', motifId: 'ajrakh-eight-point-star' },
      asset,
      { kind: 'motif', motifId: 'kalamkari-peacock' },
    ]);
    expect(listUsedAssetIds(project)).toEqual(['ast_upload01']);
    expect(listUsedSources(null)).toEqual([]);
  });
});

describe('createOriginalProject', () => {
  it('returns the garment design with the same identity fields, cached and frozen', () => {
    const project = ops.updateRegion(sample(), 'collar', { color: '#000000' });
    const original = createOriginalProject(project);
    expect(original.id).toBe(project.id);
    expect(original.regions.collar.color).toBe('#211c1a');
    expect(original.motifs.front).toEqual([]);
    expect(Object.isFrozen(original.regions)).toBe(true);
    expect(createOriginalProject(project).regions).toBe(original.regions);
    expect(createOriginalProject({ garmentId: 'nope' })).toBeNull();
  });
});

describe('applyDesign / createProjectFromDesign', () => {
  it('merges partial regions, borders and motifs, validated', () => {
    const project = createProjectFromDesign({
      garmentId: 'kurta',
      name: 'Pink cape',
      design: {
        palette: ['#E8A0B4', '#211c1a'],
        regions: {
          collar: {
            color: '#e8a0b4',
            prints: [{ source: { kind: 'motif', motifId: 'paisley-buta' }, repeat: 'scatter' }],
          },
          'front-body': { opacity: 0.5 },
          unknown: { color: '#000000' },
        },
        borders: { 'sleeve-border': { visible: true, lines: { outer: { color: '#FFFFFF' } } } },
        motifs: {
          front: [
            { source: { kind: 'motif', motifId: 'kalamkari-peacock' }, x: 300 },
            { source: { kind: 'motif', motifId: 'gone' } },
          ],
        },
        fabric: { textureId: 'linen' },
        stage: { background: 'sand' },
      },
      look: { season: 'resort', description: 'Breezy' },
    });
    expect(project.name).toBe('Pink cape');
    expect(project.palette).toEqual(['#e8a0b4', '#211c1a']);
    expect(project.regions.collar.prints[0]).toMatchObject({ repeat: 'scatter' });
    expect(project.regions.collar.prints[0].id).toMatch(/^lyr_/);
    expect(project.regions['front-body']).toMatchObject({ color: '#70213f', opacity: 0.5 });
    expect(project.regions['front-body'].prints).toHaveLength(1);
    expect(project.borders['sleeve-border'].visible).toBe(true);
    expect(project.borders['sleeve-border'].lines.outer.color).toBe('#ffffff');
    expect(project.borders['sleeve-border'].lines.outer.width).toBe(3);
    expect(project.motifs.front).toHaveLength(1);
    expect(project.fabric).toEqual({ textureId: 'linen', intensity: 0.4 });
    expect(project.stage.background).toBe('sand');
    expect(project.look).toMatchObject({ season: 'resort', description: 'Breezy' });
  });

  it('ignores unusable designs', () => {
    const project = createProject({ garmentId: 'kurta' });
    expect(applyDesign(project, null)).toBe(project);
    expect(() => createProjectFromDesign({ garmentId: 'nope' })).toThrow(AppError);
  });
});

describe('createProjectFromSampleLook', () => {
  const look = {
    number: '01',
    title: 'The Pink Cape',
    description: 'A cape-sleeve blouse in hand-blocked Ajrakh.',
    fabric: ['Hand-block printed Ajrakh silk', 'Tailored cotton-linen'],
    details: ['Cape sleeves', 'Mandarin collar'],
    season: 'spring-summer',
    images: {},
    remix: {
      garmentId: 'kurta',
      name: 'The Pink Cape',
      design: { regions: { collar: { color: '#e8a0b4' } } },
    },
  };

  it('builds a project with look details and a provenance note', () => {
    const project = createProjectFromSampleLook(look);
    expect(project.name).toBe('The Pink Cape');
    expect(project.collectionId).toBeNull();
    expect(project.regions.collar.color).toBe('#e8a0b4');
    expect(project.look).toEqual({
      description: 'A cape-sleeve blouse in hand-blocked Ajrakh.',
      fabric: 'Hand-block printed Ajrakh silk · Tailored cotton-linen',
      details: 'Cape sleeves\nMandarin collar',
      season: 'spring-summer',
      notes: 'Remixed from Look 01, The Pink Cape.',
    });
  });

  it('prefers look details authored with the remix design', () => {
    const authored = {
      notes: 'Remixed from Look 01 — The Pink Cape, Hues Collection 1 by Rupa V.',
      fabric: 'Silk',
    };
    const project = createProjectFromSampleLook({
      ...look,
      remix: { ...look.remix, design: { look: authored } },
    });
    expect(project.look).toMatchObject({
      ...authored,
      season: 'spring-summer',
      description: look.description,
    });
  });

  it('falls back to "<title> remix" and rejects unusable looks', () => {
    const project = createProjectFromSampleLook({
      ...look,
      remix: { garmentId: 'kurta', design: {} },
    });
    expect(project.name).toBe('The Pink Cape remix');
    expect(() => createProjectFromSampleLook({ ...look, remix: { garmentId: 'nope' } })).toThrow(
      AppError,
    );
    expect(() => createProjectFromSampleLook(null)).toThrow(/cannot be remixed/);
  });
});
