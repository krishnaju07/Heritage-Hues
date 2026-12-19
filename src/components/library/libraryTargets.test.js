import { describe, expect, it } from 'vitest';
import { getGarment } from '@/assets/garments';
import { defaultBorderId, defaultRegionId, resolveTargets } from './libraryTargets.js';

const kurta = getGarment('kurta');

describe('library targets', () => {
  it('picks the body region drawn in the current view', () => {
    expect(defaultRegionId(kurta, 'front')).toBe('front-body');
    expect(defaultRegionId(kurta, 'back')).toBe('back-body');
    expect(defaultRegionId(null, 'front')).toBeNull();
  });

  it('prefers a border that is already visible', () => {
    const first = defaultBorderId({ borders: {} }, kurta, 'front');
    expect(kurta.views.front.borders.map((b) => b.id)).toContain(first);
    const visible = { borders: { 'neckline-border': { visible: true } } };
    expect(defaultBorderId(visible, kurta, 'front')).toBe('neckline-border');
    expect(defaultBorderId(visible, null, 'front')).toBeNull();
  });

  it('uses the selection when it names a region or border', () => {
    const base = { project: { borders: {} }, garment: kurta, view: 'front' };
    expect(resolveTargets({ ...base, selection: { type: 'region', id: 'collar' } }).regionId).toBe('collar');
    expect(resolveTargets({ ...base, selection: { type: 'border', id: 'sleeve-border' } }).slotId).toBe('sleeve-border');
    expect(resolveTargets({ ...base, selection: { type: 'none' } }).regionId).toBe('front-body');
  });
});
