import { describe, expect, it } from 'vitest';
import { getGarment } from '@/assets/garments';
import { createProject, updateBorder, updateRegion } from '@/model';
import { garmentSwitchLosses, summariseLabels } from './garmentSwitch.js';

const kurta = getGarment('kurta');
// A target that shares only the body and sleeves with the kurta (like a shirt).
const target = {
  id: 'test-shirt',
  regions: [
    { id: 'front-body', label: 'Front body' },
    { id: 'back-body', label: 'Back body' },
    { id: 'left-sleeve', label: 'Left sleeve' },
    { id: 'right-sleeve', label: 'Right sleeve' },
  ],
  borders: [{ id: 'hem-border', label: 'Hem border' }],
};

describe('garmentSwitchLosses', () => {
  it('reports nothing for an untouched design', () => {
    const project = createProject({ garmentId: 'kurta' });
    expect(garmentSwitchLosses(project, kurta, target)).toEqual({
      regions: [],
      borders: [],
      count: 0,
    });
  });

  it('lists customised regions and borders the new garment lacks', () => {
    let project = createProject({ garmentId: 'kurta' });
    project = updateRegion(project, 'collar', { color: '#123456' });
    project = updateRegion(project, 'front-body', { color: '#654321' });
    project = updateBorder(project, 'bottom-border', { width: 120 });
    const losses = garmentSwitchLosses(project, kurta, target);
    expect(losses.regions).toEqual(['Mandarin collar']);
    expect(losses.borders).toEqual(['Hem border']);
    expect(losses.count).toBe(2);
  });

  it('is empty for the same garment or missing input', () => {
    const project = createProject({ garmentId: 'kurta' });
    expect(garmentSwitchLosses(project, kurta, kurta).count).toBe(0);
    expect(garmentSwitchLosses(null, kurta, target).count).toBe(0);
  });
});

describe('summariseLabels', () => {
  it('joins short lists naturally and truncates long ones', () => {
    expect(summariseLabels([])).toBe('');
    expect(summariseLabels(['Collar'])).toBe('Collar');
    expect(summariseLabels(['Collar', 'Cuffs'])).toBe('Collar and Cuffs');
    expect(summariseLabels(['A', 'B', 'C'])).toBe('A, B and C');
    expect(summariseLabels(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C and 2 more');
  });
});
