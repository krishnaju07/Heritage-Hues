import { describe, expect, it } from 'vitest';
import { findAssetUsages } from './assetUsages.js';

const asset = (assetId) => ({ kind: 'asset', assetId });
const motif = { kind: 'motif', motifId: 'ajrakh-rosette' };

const project = {
  motifs: {
    front: [
      { id: 'mtf_a', source: asset('ast_one') },
      { id: 'mtf_b', source: motif },
    ],
    back: [{ id: 'mtf_c', source: asset('ast_one') }],
  },
  regions: {
    'front-body': {
      prints: [
        { id: 'lyr_1', source: asset('ast_one') },
        { id: 'lyr_2', source: motif },
      ],
    },
    collar: { prints: [] },
  },
  borders: {
    'bottom-border': { layers: [{ id: 'lyr_3', source: asset('ast_one') }] },
    'sleeve-border': { layers: [{ id: 'lyr_4', source: asset('ast_two') }] },
  },
};

describe('findAssetUsages', () => {
  it('finds placed motifs, print layers and border layers using the asset', () => {
    expect(findAssetUsages(project, 'ast_one')).toEqual({
      motifs: { front: ['mtf_a'], back: ['mtf_c'] },
      prints: [{ regionId: 'front-body', layerId: 'lyr_1' }],
      borders: [{ slotId: 'bottom-border', layerId: 'lyr_3' }],
      count: 4,
    });
  });

  it('reports nothing for unused assets and bad input', () => {
    expect(findAssetUsages(project, 'ast_three').count).toBe(0);
    expect(findAssetUsages(null, 'ast_one').count).toBe(0);
    expect(findAssetUsages(project, undefined).count).toBe(0);
  });
});
