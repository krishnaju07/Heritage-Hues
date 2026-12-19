import { describe, expect, it } from 'vitest';
import { FRAMES } from '@/assets/garments';
import { KEEPSAKE_FORMAT_GROUPS, getKeepsakeFormat } from '@/assets/keepsakes';
import { ARTBOARD } from '@/constants';
import { buildFrameChoices, frameOutline, frameSizeLabel, groupFrameChoices } from './frameChoices.js';

const choices = (options = {}) => buildFrameChoices({ frames: FRAMES, getFormat: getKeepsakeFormat, ...options });

const aspectOf = (format) =>
  format.widthMm ? format.widthMm / format.heightMm : format.digital.width / format.digital.height;

describe('the seven frames', () => {
  it('maps every frame to its keepsake format, in the contract order', () => {
    expect(choices().map((c) => [c.id, c.formatId])).toEqual([
      ['frame-bookmark', 'bookmark'],
      ['frame-mini-print', 'mini-print'],
      ['frame-postcard', 'postcard'],
      ['frame-magnet', 'magnet'],
      ['frame-a5-print', 'a5-print'],
      ['frame-wallpaper', 'wallpaper'],
      ['frame-social', 'social-card'],
    ]);
  });

  it('labels each with the format name and a short size', () => {
    expect(Object.fromEntries(choices().map((c) => [c.id, c.label]))).toEqual({
      'frame-bookmark': 'Bookmark · 2 × 6 in',
      'frame-mini-print': 'Mini frame print · 5 × 7 in',
      'frame-postcard': 'Postcard · 6 × 4 in',
      'frame-magnet': 'Magnet · 3 × 3 in',
      'frame-a5-print': 'A5 art print · 148 × 210 mm',
      'frame-wallpaper': 'Phone wallpaper · 1290 × 2796',
      'frame-social': 'Social card · 1080 × 1350',
    });
  });

  it('says the size in words for screen readers', () => {
    const spoken = Object.fromEntries(choices().map((c) => [c.formatId, c.spokenSize]));
    expect(spoken.bookmark).toBe('2 by 6 inches');
    expect(spoken['a5-print']).toBe('148 by 210 millimetres');
    expect(spoken.wallpaper).toBe('1290 by 2796 pixels');
  });

  it('groups paper and screen keepsakes', () => {
    const groups = groupFrameChoices(choices(), KEEPSAKE_FORMAT_GROUPS);
    expect(groups.map((g) => [g.id, g.label, g.choices.length])).toEqual([
      ['paper', 'To print', 5],
      ['screen', 'For screens', 2],
    ]);
  });

  it('links to the frame studio and passes a known look and print through', () => {
    expect(choices()[0].href).toBe('/studio/new?garment=frame-bookmark');
    expect(choices({ printId: 'archive-04' })[2].href).toBe('/studio/new?garment=frame-postcard&print=archive-04');
    expect(choices({ lookNumber: '04' })[3].href).toBe('/studio/new?garment=frame-magnet&look=04');
    expect(choices({ printId: 'not-a-print', lookNumber: '99' })[2].href).toBe('/studio/new?garment=frame-postcard');
  });
});

describe('true proportions', () => {
  it('draws each frame from its bounds, at the exact format aspect, on the artboard', () => {
    for (const choice of choices()) {
      const { x, y, width, height } = choice.bounds;
      expect(width / height).toBeCloseTo(aspectOf(getKeepsakeFormat(choice.formatId)), 2);
      expect(x).toBeGreaterThan(0);
      expect(y).toBeGreaterThan(0);
      expect(x + width).toBeLessThan(ARTBOARD.width);
      expect(y + height).toBeLessThan(ARTBOARD.height);
      expect(choice.outline.silhouette).toMatch(/^M/);
    }
  });

  it('shows the windows, the tassel hole and the clock zone the frames define', () => {
    const byId = Object.fromEntries(choices().map((c) => [c.id, c.outline]));
    expect(byId['frame-bookmark'].holes).toHaveLength(1);
    expect(byId['frame-mini-print'].panel).toMatch(/^M/);
    expect(byId['frame-a5-print'].panel).toMatch(/^M/);
    expect(byId['frame-postcard'].panel).toBeNull();
    expect(byId['frame-wallpaper'].lines.length).toBeGreaterThan(0);
  });
});

describe('mapping rules', () => {
  const bounds = { x: 400, y: 150, width: 400, height: 1200 };

  it('reads silhouette, panel, holes and lines from the front view', () => {
    const frame = {
      id: 'frame-bookmark',
      keepsakeFormatId: 'bookmark',
      bounds,
      views: {
        front: {
          silhouette: 'M400 150H800V1350H400Z',
          regions: [{ id: 'field', path: 'M0 0' }, { id: 'panel', path: 'M450 200H750V1300H450Z' }],
          details: [{ kind: 'button', x: 600, y: 240, r: 24 }, { kind: 'line', path: 'M500 300H700' }],
        },
      },
    };
    const [choice] = buildFrameChoices({ frames: [frame], getFormat: getKeepsakeFormat });
    expect(choice.bounds).toBe(bounds);
    expect(choice.outline).toEqual({
      silhouette: 'M400 150H800V1350H400Z',
      panel: 'M450 200H750V1300H450Z',
      holes: [{ x: 600, y: 240, r: 24 }],
      lines: ['M500 300H700'],
    });
  });

  it('draws a frame without geometry as its bounds', () => {
    expect(frameOutline({}, bounds)).toEqual({
      silhouette: 'M400 150H800V1350H400Z',
      panel: null,
      holes: [],
      lines: [],
    });
  });

  it('leaves out frames with an unknown format or no valid bounds', () => {
    const list = buildFrameChoices({
      frames: [
        { id: 'frame-ghost', keepsakeFormatId: 'nope', bounds },
        { id: 'frame-flat', keepsakeFormatId: 'magnet', bounds: { x: 0, y: 0, width: 0, height: 10 } },
        { id: 'frame-magnet', keepsakeFormatId: 'magnet', bounds },
        null,
      ],
      getFormat: getKeepsakeFormat,
    });
    expect(list.map((c) => c.id)).toEqual(['frame-magnet']);
  });

  it('labels a screen format by its pixels', () => {
    expect(frameSizeLabel({ kind: 'digital', digital: { width: 10, height: 20 } })).toBe('10 × 20');
  });
});
