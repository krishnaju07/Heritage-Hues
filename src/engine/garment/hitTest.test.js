import { describe, expect, it } from 'vitest';
import { fixtureGarment, fixtureProject } from './garment.fixture.js';
import { getSilhouetteBounds, hitTestBorder, hitTestRegion } from './hitTest.js';

describe('hitTestRegion', () => {
  it('returns the topmost region under the point (reverse draw order)', () => {
    expect(hitTestRegion(fixtureGarment, 'front', 450, 300)).toBe('sleeve');
    expect(hitTestRegion(fixtureGarment, 'front', 200, 300)).toBe('body');
    expect(hitTestRegion(fixtureGarment, 'front', 50, 50)).toBeNull();
  });

  it('skips hidden regions when a project is given, and rejects bad input', () => {
    const project = fixtureProject();
    project.regions.sleeve.visible = false;
    expect(hitTestRegion(fixtureGarment, 'front', 450, 300, { project })).toBe('body');
    expect(hitTestRegion(fixtureGarment, 'front', Number.NaN, 300)).toBeNull();
    expect(hitTestRegion(fixtureGarment, 'side', 200, 300)).toBeNull();
  });
});

describe('hitTestBorder', () => {
  it('finds a visible band inside its clip region', () => {
    const project = fixtureProject();
    expect(hitTestBorder(fixtureGarment, 'front', project, 300, 670)).toBe('hem');
    expect(hitTestBorder(fixtureGarment, 'front', project, 300, 600)).toBeNull();
  });

  it('ignores hidden borders and hidden clip regions', () => {
    const hiddenBorder = fixtureProject();
    hiddenBorder.borders.hem.visible = false;
    expect(hitTestBorder(fixtureGarment, 'front', hiddenBorder, 300, 670)).toBeNull();
    const hiddenRegion = fixtureProject();
    hiddenRegion.regions.body.visible = false;
    expect(hitTestBorder(fixtureGarment, 'front', hiddenRegion, 300, 670)).toBeNull();
  });
});

describe('getSilhouetteBounds', () => {
  it('measures the view silhouette', () => {
    expect(getSilhouetteBounds(fixtureGarment, 'front')).toEqual({ x: 100, y: 100, width: 460, height: 600 });
    expect(getSilhouetteBounds(fixtureGarment, 'missing')).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });
});
