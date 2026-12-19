import { describe, expect, it } from 'vitest';
import { ARTBOARD, VIEWS } from '@/constants';
import { getKeepsakeFormat } from '@/assets/keepsakes';
import {
  FRAMES as FRAMES_FROM_GARMENTS,
  FRAME_IDS as IDS_FROM_GARMENTS,
  GARMENTS,
  GARMENT_IDS,
  buildGarmentPreviewSvg,
  getBorderMeta,
  getGarment,
  getRegionMeta,
  getViewBorders,
  getViewRegion,
  isFrame as isFrameFromGarments,
} from '../index.js';
import { builtPathBounds, flattenBuiltPath } from '../_build/path.js';
import { FRAME_IDS, FRAME_MARGIN, FRAMES, formatAspect, frameBounds, getFrame, getFrameForFormat, isFrame } from './index.js';

/* docs/EXPERIENCE.md §2: ids and formats are the contract. */
const TABLE = {
  'frame-bookmark': { format: 'bookmark', panel: false },
  'frame-mini-print': { format: 'mini-print', panel: true },
  'frame-postcard': { format: 'postcard', panel: false },
  'frame-magnet': { format: 'magnet', panel: false },
  'frame-a5-print': { format: 'a5-print', panel: true },
  'frame-wallpaper': { format: 'wallpaper', panel: false },
  'frame-social': { format: 'social-card', panel: false },
};
const GARMENT_CONTRACT = ['saree', 'kurta', 'lehenga', 'blouse', 'maxi-dress', 'jacket', 'blazer', 'shirt', 'dupatta', 'jumpsuit'];

/** The aspect a keepsake is made at, from the format data itself (trim for paper, pixels for screens). */
const realAspect = (format) =>
  format.kind === 'print' ? format.widthMm / format.heightMm : format.digital.width / format.digital.height;

const eachView = (fn) => {
  for (const f of FRAMES) for (const viewId of VIEWS) fn(f, viewId, f.views[viewId]);
};

/** Even-odd point-in-polygon over a path's flattened rings, with a small edge tolerance. */
function makeInside(d) {
  const rings = flattenBuiltPath(d, 12).map((r) => r.points);
  const onEdge = (x, y) =>
    rings.some((pts) =>
      pts.some((a, i) => {
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) <= 1.5;
      }),
    );
  return (x, y) => {
    let inside = false;
    for (const pts of rings) {
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
    return inside || onEdge(x, y);
  };
}

const sameBox = (a, b, tolerance = 0.06) =>
  ['x', 'y', 'width', 'height'].forEach((k) => expect(Math.abs(a[k] - b[k]), k).toBeLessThanOrEqual(tolerance));

describe('frame library', () => {
  it('has the seven contract frames in chooser order, each once, frozen', () => {
    expect([...FRAME_IDS]).toEqual(Object.keys(TABLE));
    expect(new Set(FRAME_IDS).size).toBe(7);
    expect(Object.isFrozen(FRAMES)).toBe(true);
    expect(Object.isFrozen(FRAMES[0].views.front.regions[0])).toBe(true);
    expect(Object.isFrozen(FRAMES[0].defaults.regions.field.prints[0])).toBe(true);
  });

  it.each(Object.entries(TABLE))('%s is a frame for its keepsake format', (id, spec) => {
    const frame = getFrame(id);
    expect(frame.kind).toBe('frame');
    expect(frame.keepsakeFormatId).toBe(spec.format);
    expect(getKeepsakeFormat(spec.format)).not.toBeNull();
    expect(getFrameForFormat(spec.format)).toBe(frame);
    expect(frame.name.length).toBeGreaterThan(2);
    expect(frame.sizeLabel).toMatch(/\d/);
    expect(frame.description.length).toBeGreaterThan(10);
  });

  it('is reachable from @/assets/garments without joining GARMENTS', () => {
    expect(FRAMES_FROM_GARMENTS).toBe(FRAMES);
    expect(IDS_FROM_GARMENTS).toBe(FRAME_IDS);
    expect(isFrameFromGarments).toBe(isFrame);
    for (const id of FRAME_IDS) expect(getGarment(id)).toBe(getFrame(id));
    expect([...GARMENT_IDS]).toEqual(GARMENT_CONTRACT);
    expect(GARMENTS.map((g) => g.id)).toEqual(GARMENT_CONTRACT);
    GARMENTS.forEach((g) => expect(isFrame(g)).toBe(false));
    expect(getGarment('kurta').name).toBe('Kurta');
    expect(getRegionMeta('frame-mini-print', 'panel')).toMatchObject({ id: 'panel', group: 'trims' });
    expect(getBorderMeta('frame-bookmark', 'edge-border')).toMatchObject({ id: 'edge-border' });
    expect(getViewRegion('frame-postcard', 'front', 'field').path).toMatch(/^M /);
    expect(getViewBorders('frame-a5-print', 'front', 'panel-border')).toHaveLength(1);
  });

  it('isFrame accepts definitions and ids and rejects everything else', () => {
    expect(isFrame(getFrame('frame-magnet'))).toBe(true);
    expect(isFrame('frame-magnet')).toBe(true);
    expect(isFrame('kurta')).toBe(false);
    expect(isFrame(getGarment('kurta'))).toBe(false);
    for (const value of [null, undefined, 42, {}, 'frame-nope', { kind: 'garment' }]) expect(isFrame(value)).toBe(false);
    expect(getFrame('constructor')).toBeNull();
    expect(getFrame(7)).toBeNull();
    expect(getFrameForFormat('story')).toBeNull();
  });

  it('declares field (+ panel) and edge-border (+ panel-border) in the right views', () => {
    for (const [id, spec] of Object.entries(TABLE)) {
      const frame = getFrame(id);
      const regionIds = frame.regions.map((r) => r.id);
      const slotIds = frame.borders.map((b) => b.id);
      expect(regionIds).toEqual(spec.panel ? ['field', 'panel'] : ['field']);
      expect(slotIds).toEqual(spec.panel ? ['edge-border', 'panel-border'] : ['edge-border']);
      for (const r of frame.regions) expect(['body', 'sleeves', 'trims', 'drape']).toContain(r.group);
      const { front, back } = frame.views;
      expect(front.regions.map((r) => r.id)).toEqual(regionIds);
      expect(back.regions.map((r) => r.id)).toEqual(['field']);
      expect(front.borders.map((b) => b.id)).toEqual(slotIds);
      expect(back.borders.map((b) => b.id)).toEqual(['edge-border']);
    }
  });
});

describe('frame bounds', () => {
  it.each(Object.entries(TABLE))('%s has the format aspect, centred and as large as fits', (id, spec) => {
    const { bounds } = getFrame(id);
    const format = getKeepsakeFormat(spec.format);
    const aspect = bounds.width / bounds.height;
    expect(Math.abs(aspect / realAspect(format) - 1)).toBeLessThan(0.005);
    expect(formatAspect(format)).toBeCloseTo(realAspect(format), 12);
    expect(Math.abs(bounds.x + bounds.width / 2 - ARTBOARD.width / 2)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(bounds.y + bounds.height / 2 - ARTBOARD.height / 2)).toBeLessThanOrEqual(0.05);
    expect(Math.min(bounds.x, bounds.y)).toBeGreaterThanOrEqual(FRAME_MARGIN - 0.05);
    // As large as fits: one pair of sides touches the margin.
    expect(Math.abs(Math.min(bounds.x, bounds.y) - FRAME_MARGIN)).toBeLessThanOrEqual(0.05);
    expect(frameBounds(spec.format)).toEqual(bounds);
  });

  it('match the frame outline in both views', () => {
    eachView((f, viewId, view) => sameBox(builtPathBounds(view.silhouette), f.bounds));
  });

  it('refuse unknown formats', () => {
    expect(() => frameBounds('poster')).toThrow(/unknown keepsake format/);
  });
});

describe('frame geometry', () => {
  it('silhouettes and regions are closed and inside the artboard margins', () => {
    eachView((f, viewId, view) => {
      for (const d of [view.silhouette, ...view.regions.map((r) => r.path)]) {
        const subpaths = flattenBuiltPath(d);
        expect(subpaths.length, `${f.id} ${viewId}`).toBe(1);
        expect(subpaths[0].closed, `${f.id} ${viewId} closed`).toBe(true);
        const b = builtPathBounds(d);
        expect(b.x).toBeGreaterThanOrEqual(FRAME_MARGIN - 0.05);
        expect(b.y).toBeGreaterThanOrEqual(FRAME_MARGIN - 0.05);
        expect(b.x + b.width).toBeLessThanOrEqual(ARTBOARD.width - FRAME_MARGIN + 0.05);
        expect(b.y + b.height).toBeLessThanOrEqual(ARTBOARD.height - FRAME_MARGIN + 0.05);
      }
    });
  });

  it('every region stays within the frame, and the field is the whole frame', () => {
    eachView((f, viewId, view) => {
      const inside = makeInside(view.silhouette);
      for (const r of view.regions) {
        const outside = flattenBuiltPath(r.path, 6)[0].points.filter(([x, y]) => !inside(x, y));
        expect(outside, `${f.id} ${viewId} ${r.id}`).toEqual([]);
        expect(r).toMatchObject({ grain: 0, shade: 0, warp: { type: 'none' } });
      }
      expect(view.regions[0].path).toBe(view.silhouette);
    });
  });

  it('a window leaves a generous margin of field on every side', () => {
    for (const f of FRAMES.filter((frame) => TABLE[frame.id].panel)) {
      const panel = builtPathBounds(getViewRegion(f, 'front', 'panel').path);
      const short = Math.min(f.bounds.width, f.bounds.height);
      expect(panel.x - f.bounds.x).toBeGreaterThan(short * 0.12);
      expect(panel.y - f.bounds.y).toBeGreaterThan(short * 0.12);
      expect(f.bounds.x + f.bounds.width - (panel.x + panel.width)).toBeGreaterThan(short * 0.12);
      // Bottom-weighted, as a framer cuts a mount.
      expect(f.bounds.y + f.bounds.height - (panel.y + panel.height)).toBeGreaterThan(panel.y - f.bounds.y);
    }
  });

  it('only the magnet has rounded corners', () => {
    for (const f of FRAMES) expect(f.views.front.silhouette.includes(' C '), f.id).toBe(f.id === 'frame-magnet');
  });

  it('border slots are closed rings on the frame edge and the window, clipped to regions of the view', () => {
    eachView((f, viewId, view) => {
      const regionIds = new Set(view.regions.map((r) => r.id));
      for (const b of view.borders) {
        expect(['left', 'center', 'right']).toContain(b.side);
        expect(b.clip.length).toBeGreaterThan(0);
        b.clip.forEach((rid) => expect(regionIds.has(rid), `${f.id} ${viewId} ${b.id} clip ${rid}`).toBe(true));
        // A perimeter is a ring: closed, so the engine mitres every corner and spaces motifs evenly all round.
        const rings = flattenBuiltPath(b.path);
        expect(rings).toHaveLength(1);
        expect(rings[0].closed).toBe(true);
        const follows = b.id === 'edge-border' ? view.silhouette : getViewRegion(f, viewId, 'panel').path;
        sameBox(builtPathBounds(b.path), builtPathBounds(follows));
      }
      const edge = view.borders.find((b) => b.id === 'edge-border');
      expect(edge.side).toBe('left');
      expect(edge.clip).toEqual(['field']);
    });
  });

  it('edge rings run counter-clockwise, so a left band lies inside the frame', () => {
    eachView((f, viewId, view) => {
      const pts = flattenBuiltPath(view.borders[0].path)[0].points;
      let twiceArea = 0;
      for (let i = 0; i < pts.length; i += 1) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        twiceArea += ax * by - bx * ay;
      }
      expect(twiceArea, `${f.id} ${viewId}`).toBeLessThan(0);
    });
  });

  it('has no folds and no seams', () => {
    eachView((f, viewId, view) => {
      expect(view.folds).toEqual([]);
      expect(view.seams).toEqual([]);
    });
  });

  it('details: the bookmark tassel hole and the wallpaper clock-zone hint only', () => {
    eachView((f, viewId, view) => {
      if (f.id === 'frame-bookmark') {
        expect(view.details).toHaveLength(1);
        const [hole] = view.details;
        expect(hole).toMatchObject({ kind: 'button', hole: true });
        expect(Math.abs(hole.x - (f.bounds.x + f.bounds.width / 2))).toBeLessThanOrEqual(0.05);
        expect(hole.r).toBeGreaterThanOrEqual(8);
        expect(hole.r).toBeLessThanOrEqual(30);
        expect(hole.y - hole.r).toBeGreaterThan(f.bounds.y + 56); // clear of a tendril-width top band
        expect(hole.y).toBeLessThan(f.bounds.y + f.bounds.height * 0.2);
      } else if (f.id === 'frame-wallpaper' && viewId === 'front') {
        expect(view.details).toHaveLength(1);
        const [hint] = view.details;
        expect(hint).toMatchObject({ kind: 'line', guide: true });
        const box = builtPathBounds(hint.path);
        expect(flattenBuiltPath(hint.path)[0].closed).toBe(true);
        expect(box.y).toBeGreaterThan(f.bounds.y);
        expect(box.y + box.height).toBeLessThan(f.bounds.y + f.bounds.height * 0.3);
      } else {
        expect(view.details, `${f.id} ${viewId}`).toEqual([]);
      }
    });
  });
});

describe('frame previews', () => {
  it('draw as true-proportion SVG outlines fitted to the frame', () => {
    for (const f of FRAMES) {
      const svg = buildGarmentPreviewSvg(f, 'front', { frame: 'garment', padding: 0 });
      const [, , , w, h] = /viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/.exec(svg).map(Number);
      expect(Math.abs(w / h - f.bounds.width / f.bounds.height)).toBeLessThan(0.002);
      expect(svg).toContain('data-region="field"');
      expect(svg).toContain('data-border="edge-border"');
      if (f.regions.some((r) => r.id === 'panel')) expect(svg).toContain('data-region="panel"');
    }
  });
});
