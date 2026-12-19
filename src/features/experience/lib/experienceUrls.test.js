import { describe, expect, it } from 'vitest';
import {
  buildCreateUrl,
  buildFrameChooserUrl,
  buildFrameStudioUrl,
  cleanLookNumber,
  cleanPrintId,
  entryStep,
  readExperienceParams,
} from './experienceUrls.js';

const read = (query) => readExperienceParams(new URLSearchParams(query));

describe('reading the URL', () => {
  it('opens at the question unless a known step is asked for', () => {
    expect(read('')).toEqual({ step: 'ask', entry: 'ask', lookNumber: null, printId: null });
    expect(read('step=choose').step).toBe('choose');
    expect(read('step=show').step).toBe('show');
    expect(read('step=frames').step).toBe('ask');
    expect(readExperienceParams(undefined).step).toBe('ask');
  });

  it('opens at the chooser when a look or print came along, unless a step is asked for', () => {
    expect(read('look=04')).toMatchObject({ step: 'choose', entry: 'choose', lookNumber: '04' });
    expect(read('print=archive-03').step).toBe('choose');
    expect(read('look=04&step=ask').step).toBe('ask');
    expect(read('look=99').step).toBe('ask');
    expect(entryStep()).toBe('ask');
  });

  it('accepts only looks and prints the library knows', () => {
    expect(read('look=4&print=archive-04')).toMatchObject({ lookNumber: '04', printId: 'archive-04' });
    expect(read('look=11&print=<script>')).toMatchObject({ lookNumber: null, printId: null });
    expect(cleanLookNumber(' 10 ')).toBe('10');
    expect(cleanPrintId('archive-11')).toBeNull();
    expect(cleanPrintId(42)).toBeNull();
  });
});

describe('building links', () => {
  it('opens the frame studio with the dressing carried along', () => {
    expect(buildFrameStudioUrl('frame-magnet')).toBe('/studio/new?garment=frame-magnet');
    expect(buildFrameStudioUrl('frame-magnet', { printId: 'archive-02' })).toBe(
      '/studio/new?garment=frame-magnet&print=archive-02',
    );
    expect(buildFrameStudioUrl('frame-magnet', { lookNumber: '7' })).toBe('/studio/new?garment=frame-magnet&look=07');
    expect(buildFrameStudioUrl('frame-magnet', { lookNumber: '04', printId: 'archive-08' })).toBe(
      '/studio/new?garment=frame-magnet&look=04&print=archive-08',
    );
    expect(buildFrameStudioUrl('kurta')).toBe('/studio/new');
    expect(buildFrameStudioUrl('frame-magnet', { printId: '../x', lookNumber: 'x' })).toBe(
      '/studio/new?garment=frame-magnet',
    );
  });

  it('links into the flow for the lookbook ("Start creating", "Make it yours")', () => {
    expect(buildCreateUrl()).toBe('/create');
    expect(buildCreateUrl({ lookNumber: '4' })).toBe('/create?look=04');
    expect(buildCreateUrl({ step: 'show' })).toBe('/create?step=show');
    expect(buildCreateUrl({ step: 'ask' })).toBe('/create');
    expect(buildCreateUrl({ step: 'ask', lookNumber: '04' })).toBe('/create?step=ask&look=04');
    expect(buildCreateUrl({ step: 'nowhere', printId: 'nope' })).toBe('/create');
    expect(buildFrameChooserUrl()).toBe('/create?step=choose');
    expect(buildFrameChooserUrl({ printId: 'archive-06' })).toBe('/create?print=archive-06');
  });
});
