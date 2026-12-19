import { describe, expect, it } from 'vitest';
import {
  buildCreateUrl,
  buildExtraUrl,
  buildNewDesignUrl,
  buildProjectUrl,
  buildRemixUrl,
} from './studioLinks.js';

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

describe('buildRemixUrl', () => {
  it('links every lookbook look as ?remix=01 … 10', () => {
    expect(buildRemixUrl('03')).toBe('/studio/new?remix=03');
    expect(buildRemixUrl('10')).toBe('/studio/new?remix=10');
    expect(buildRemixUrl(7)).toBe('/studio/new?remix=07');
    expect(buildRemixUrl('3')).toBe('/studio/new?remix=03');
  });
  it('refuses numbers with no look and anything that is not a number', () => {
    expect(buildRemixUrl('11')).toBe('/studio/new');
    expect(buildRemixUrl('00')).toBe('/studio/new');
    expect(buildRemixUrl('<script>')).toBe('/studio/new');
    expect(buildRemixUrl(undefined)).toBe('/studio/new');
  });
  it('adds the collection a remix should land in, when its id is valid', () => {
    expect(buildRemixUrl('05', { collectionId: 'col_abc123' })).toBe(
      '/studio/new?remix=05&collection=col_abc123',
    );
    expect(buildRemixUrl('05', { collectionId: 'col_../x' })).toBe('/studio/new?remix=05');
    expect(buildRemixUrl('05', { collectionId: null })).toBe('/studio/new?remix=05');
  });
});

describe('buildExtraUrl', () => {
  it('links the studio extras as ?extra=<id>', () => {
    expect(buildExtraUrl('archive-09-saree')).toBe('/studio/new?extra=archive-09-saree');
    expect(buildExtraUrl('archive-10-dupatta', { collectionId: 'col_abc123' })).toBe(
      '/studio/new?extra=archive-10-dupatta&collection=col_abc123',
    );
  });
  it('refuses ids that are not studio extras', () => {
    expect(buildExtraUrl('archive-11-saree')).toBe('/studio/new');
    expect(buildExtraUrl('ARCHIVE-09-SAREE')).toBe('/studio/new');
    expect(buildExtraUrl(42)).toBe('/studio/new');
  });
});

describe('buildProjectUrl', () => {
  it('links valid ids to the studio and anything else to the list', () => {
    expect(buildProjectUrl('prj_abc123')).toBe('/studio/prj_abc123');
    expect(buildProjectUrl('javascript:alert(1)')).toBe('/projects');
  });
});

describe('buildCreateUrl', () => {
  it('opens the question with nothing preselected', () => {
    expect(buildCreateUrl()).toBe('/create');
  });
  it('preselects a lookbook look as ?look=01 … 10', () => {
    expect(buildCreateUrl({ lookNumber: '04' })).toBe('/create?look=04');
    expect(buildCreateUrl({ lookNumber: 10 })).toBe('/create?look=10');
  });
  it('drops looks and prints the lookbook does not know', () => {
    expect(buildCreateUrl({ lookNumber: '42' })).toBe('/create');
    expect(buildCreateUrl({ printId: 'not-a-print' })).toBe('/create');
  });
  it('passes a known print', () => {
    expect(buildCreateUrl({ printId: 'archive-01' })).toBe('/create?print=archive-01');
  });
});
