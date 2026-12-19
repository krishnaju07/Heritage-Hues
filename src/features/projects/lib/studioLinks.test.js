import { describe, expect, it } from 'vitest';
import { buildNewDesignUrl, buildProjectUrl, buildRemixUrl } from './studioLinks.js';

describe('buildNewDesignUrl', () => {
  it('encodes garment, name and collection', () => {
    expect(
      buildNewDesignUrl({ garmentId: 'kurta', name: 'Indigo & gold', collectionId: 'col_abc123' }),
    ).toBe('/studio/new?garment=kurta&name=Indigo+%26+gold&collection=col_abc123');
  });
  it('drops invalid parts', () => {
    expect(buildNewDesignUrl({ garmentId: '../x', name: '   ', collectionId: 'nope' })).toBe(
      '/studio/new',
    );
    expect(buildNewDesignUrl()).toBe('/studio/new');
  });
  it('sanitises and caps the name', () => {
    const url = new URL(
      buildNewDesignUrl({ garmentId: 'saree', name: `a\u0000b ${'x'.repeat(200)}` }),
      'http://x',
    );
    expect(url.searchParams.get('name').startsWith('ab x')).toBe(true);
    expect(url.searchParams.get('name').length).toBe(80);
  });
});

describe('buildRemixUrl and buildProjectUrl', () => {
  it('accepts two-digit look numbers only', () => {
    expect(buildRemixUrl('03')).toBe('/studio/new?remix=03');
    expect(buildRemixUrl('3')).toBe('/studio/new');
    expect(buildRemixUrl('<script>')).toBe('/studio/new');
  });
  it('links valid ids to the studio and anything else to the list', () => {
    expect(buildProjectUrl('prj_abc123')).toBe('/studio/prj_abc123');
    expect(buildProjectUrl('javascript:alert(1)')).toBe('/projects');
  });
});
