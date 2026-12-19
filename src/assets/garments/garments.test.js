import { describe, expect, it } from 'vitest';
import {
  ARTBOARD,
  BLEND_IDS,
  BORDER_ARRANGEMENTS,
  CAPS,
  LIMITS,
  REPEAT_IDS,
  VIEWS,
} from '@/constants';
import { MOTIF_IDS } from '@/assets/motifs';
import {
  GARMENTS,
  GARMENT_IDS,
  getBorderMeta,
  getGarment,
  getRegionMeta,
  getViewBorders,
  getViewRegion,
} from './index.js';
import { builtPathBounds, flattenBuiltPath } from './_build/path.js';

/* docs/ARCHITECTURE.md §5.1: ids are the contract. F = front, B = back. */
const TABLE = {
  saree: {
    regions: { body: 'FB', pleats: 'F', pallu: 'FB', blouse: 'FB', 'blouse-sleeves': 'FB' },
    borders: {
      'top-border': 'FB',
      'bottom-border': 'FB',
      'side-border': 'F',
      'pallu-border': 'FB',
    },
  },
  kurta: {
    regions: {
      'front-body': 'F',
      'back-body': 'B',
      neckline: 'F',
      collar: 'FB',
      'left-sleeve': 'FB',
      'right-sleeve': 'FB',
      cuffs: 'FB',
      placket: 'F',
    },
    borders: {
      'bottom-border': 'FB',
      'neckline-border': 'F',
      'sleeve-border': 'FB',
      'placket-border': 'F',
    },
  },
  lehenga: {
    regions: {
      skirt: 'FB',
      'kali-panels': 'FB',
      waistband: 'FB',
      choli: 'FB',
      'choli-sleeves': 'FB',
    },
    borders: {
      'hem-border': 'FB',
      'waist-border': 'FB',
      'sleeve-border': 'FB',
      'kali-border': 'FB',
    },
  },
  blouse: {
    regions: { front: 'F', back: 'B', 'left-sleeve': 'FB', 'right-sleeve': 'FB', cape: 'FB' },
    borders: {
      'neckline-border': 'FB',
      'sleeve-border': 'FB',
      'hem-border': 'FB',
      'cape-border': 'FB',
    },
  },
  'maxi-dress': {
    regions: {
      bodice: 'FB',
      yoke: 'FB',
      skirt: 'FB',
      'left-sleeve': 'FB',
      'right-sleeve': 'FB',
      cuffs: 'FB',
      belt: 'FB',
    },
    borders: { 'hem-border': 'FB', 'yoke-border': 'FB', 'cuff-border': 'FB', 'slit-border': 'F' },
  },
  jacket: {
    regions: {
      'front-left': 'F',
      'front-right': 'F',
      'back-body': 'B',
      collar: 'FB',
      'left-sleeve': 'FB',
      'right-sleeve': 'FB',
    },
    borders: {
      'front-edge-border': 'F',
      'hem-border': 'FB',
      'cuff-border': 'FB',
      'collar-border': 'FB',
    },
  },
  blazer: {
    regions: {
      'front-body': 'F',
      'back-body': 'B',
      lapels: 'F',
      collar: 'FB',
      'left-sleeve': 'FB',
      'right-sleeve': 'FB',
      pockets: 'F',
    },
    borders: { 'lapel-border': 'F', 'hem-border': 'FB', 'cuff-border': 'FB', 'pocket-border': 'F' },
  },
  shirt: {
    regions: {
      'front-body': 'F',
      'back-body': 'B',
      yoke: 'B',
      collar: 'FB',
      placket: 'F',
      'left-sleeve': 'FB',
      'right-sleeve': 'FB',
      cuffs: 'FB',
      pocket: 'F',
    },
    borders: {
      'placket-border': 'F',
      'hem-border': 'FB',
      'cuff-border': 'FB',
      'collar-border': 'FB',
    },
  },
  dupatta: {
    regions: { field: 'FB', 'end-panels': 'FB' },
    borders: { 'long-borders': 'FB', 'end-borders': 'FB' },
  },
  jumpsuit: {
    regions: {
      bodice: 'FB',
      waistband: 'FB',
      trousers: 'FB',
      'left-sleeve': 'FB',
      'right-sleeve': 'FB',
    },
    borders: {
      'neckline-border': 'FB',
      'waist-border': 'FB',
      'hem-border': 'FB',
      'sleeve-border': 'FB',
    },
  },
};

/* §6 required motif ids. */
const REQUIRED_MOTIFS = [
  ...[
    'eight-point-star',
    'rosette',
    'jaal-lattice',
    'mihrab',
    'chevron',
    'trefoil',
    'carnation-roundel',
    'star-in-square',
    'dot-grid',
    'kangura',
    'quatrefoil',
    'hexagram',
  ].map((n) => `ajrakh-${n}`),
  ...[
    'lotus',
    'tree-of-life',
    'peacock',
    'parrot',
    'flowering-vine',
    'mango-leaf',
    'bird-on-branch',
    'lotus-pond',
    'tendril-scroll',
    'bud-spray',
    'kalash',
    'elephant',
  ].map((n) => `kalamkari-${n}`),
  ...[
    'marigold',
    'rose-buta',
    'jasmine-spray',
    'lily',
    'daisy-medallion',
    'hibiscus',
    'leaf-sprig',
    'bloom-roundel',
  ].map((n) => `floral-${n}`),
  ...['buta', 'keri', 'ambi', 'twin', 'vine', 'feather', 'mughal', 'droplet'].map(
    (n) => `paisley-${n}`,
  ),
  ...[
    'diamond-lattice',
    'chevron-stripe',
    'dot',
    'ogee',
    'hexagon',
    'stripe',
    'checker',
    'zigzag',
  ].map((n) => `geometric-${n}`),
];
const TEXTURE_IDS = [
  'silk',
  'cotton',
  'linen',
  'khadi',
  'wool',
  'velvet',
  'chanderi',
  'brocade',
  'denim',
  'organza',
];
const HEX = /^#[0-9a-f]{6}$/i;
const VIEW_LETTER = { front: 'F', back: 'B' };

const eachView = (fn) => {
  for (const g of GARMENTS) for (const viewId of VIEWS) fn(g, viewId, g.views[viewId]);
};

const inRange = (value, { min, max }) => Number.isFinite(value) && value >= min && value <= max;

/** Point-in-polygon (even-odd) over a silhouette's flattened subpaths, with a small edge tolerance. */
function makeInside(silhouette) {
  const rings = flattenBuiltPath(silhouette, 12).map((r) => r.points);
  const nearEdge = (x, y, tol) =>
    rings.some((pts) =>
      pts.some((a, i) => {
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const t = Math.max(
          0,
          Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)),
        );
        return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) <= tol;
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
    return inside || nearEdge(x, y, 1.5);
  };
}

describe('garment library', () => {
  it('has the ten contract garments in display order, each once', () => {
    expect([...GARMENT_IDS].sort()).toEqual(Object.keys(TABLE).sort());
    expect(new Set(GARMENT_IDS).size).toBe(GARMENT_IDS.length);
    expect(Object.isFrozen(GARMENTS)).toBe(true);
    expect(Object.isFrozen(GARMENTS[0].views.front.regions[0])).toBe(true);
  });

  it.each(Object.entries(TABLE))(
    '%s has every contract region and border slot in the right views',
    (id, spec) => {
      const g = getGarment(id);
      expect(g).not.toBeNull();
      expect(['Drapes', 'Tops', 'Dresses', 'Outerwear', 'Sets']).toContain(g.category);
      for (const [kind, ids] of [
        ['regions', spec.regions],
        ['borders', spec.borders],
      ]) {
        for (const [itemId, letters] of Object.entries(ids)) {
          expect(
            g[kind].some((m) => m.id === itemId),
            `${id} ${kind} meta ${itemId}`,
          ).toBe(true);
          for (const viewId of VIEWS) {
            const present = g.views[viewId][kind].some((v) => v.id === itemId);
            if (letters.includes(VIEW_LETTER[viewId]))
              expect(present, `${id} ${viewId} ${itemId}`).toBe(true);
          }
        }
      }
    },
  );

  it('has no duplicate ids and every view entry is declared in the metadata', () => {
    for (const g of GARMENTS) {
      expect(new Set(g.regions.map((r) => r.id)).size).toBe(g.regions.length);
      expect(new Set(g.borders.map((b) => b.id)).size).toBe(g.borders.length);
      for (const r of g.regions) {
        expect(['body', 'sleeves', 'trims', 'drape']).toContain(r.group);
        expect(r.label.length).toBeGreaterThan(1);
      }
      for (const viewId of VIEWS) {
        const view = g.views[viewId];
        const regionIds = view.regions.map((r) => r.id);
        expect(new Set(regionIds).size, `${g.id} ${viewId} region entries`).toBe(regionIds.length);
        regionIds.forEach((rid) => expect(g.regions.some((m) => m.id === rid)).toBe(true));
        view.borders.forEach((b) => expect(g.borders.some((m) => m.id === b.id)).toBe(true));
      }
      g.regions.forEach((m) =>
        expect(VIEWS.some((v) => g.views[v].regions.some((r) => r.id === m.id))).toBe(true),
      );
      g.borders.forEach((m) =>
        expect(VIEWS.some((v) => g.views[v].borders.some((b) => b.id === m.id))).toBe(true),
      );
    }
  });
});

describe('garment geometry', () => {
  it('silhouettes and region paths are closed and sit inside the artboard margins', () => {
    eachView((g, viewId, view) => {
      for (const d of [view.silhouette, ...view.regions.map((r) => r.path)]) {
        const subpaths = flattenBuiltPath(d);
        expect(subpaths.length).toBeGreaterThan(0);
        subpaths.forEach((s) => expect(s.closed, `${g.id} ${viewId} closed`).toBe(true));
        const b = builtPathBounds(d);
        expect(b.x).toBeGreaterThanOrEqual(60);
        expect(b.y).toBeGreaterThanOrEqual(60);
        expect(b.x + b.width).toBeLessThanOrEqual(ARTBOARD.width - 60);
        expect(b.y + b.height).toBeLessThanOrEqual(ARTBOARD.height - 60);
      }
    });
  });

  it('every region stays within its silhouette', () => {
    eachView((g, viewId, view) => {
      const inside = makeInside(view.silhouette);
      for (const r of view.regions) {
        for (const { points } of flattenBuiltPath(r.path, 6)) {
          const outside = points.filter(([x, y]) => !inside(x, y));
          expect(outside, `${g.id} ${viewId} ${r.id} outside silhouette`).toEqual([]);
        }
      }
    });
  });

  it('is centred on the artboard', () => {
    for (const g of GARMENTS) {
      const boxes = VIEWS.map((v) => builtPathBounds(g.views[v].silhouette));
      const top = Math.min(...boxes.map((b) => b.y));
      const bottom = Math.max(...boxes.map((b) => b.y + b.height));
      expect(Math.abs((top + bottom) / 2 - ARTBOARD.height / 2)).toBeLessThanOrEqual(1);
      boxes.forEach((b) =>
        expect(Math.abs(b.x + b.width / 2 - ARTBOARD.width / 2)).toBeLessThan(60),
      );
    }
  });

  it('border slots are open centre-lines clipped to regions of the same view', () => {
    eachView((g, viewId, view) => {
      const regionIds = new Set(view.regions.map((r) => r.id));
      for (const b of view.borders) {
        expect(['left', 'center', 'right']).toContain(b.side);
        expect(b.clip.length).toBeGreaterThan(0);
        b.clip.forEach((rid) =>
          expect(regionIds.has(rid), `${g.id} ${viewId} ${b.id} clip ${rid}`).toBe(true),
        );
        const [line] = flattenBuiltPath(b.path);
        expect(line.closed).toBe(false);
        expect(line.points.length).toBeGreaterThan(1);
      }
    });
  });

  it('numeric fields are finite and in range', () => {
    eachView((g, viewId, view) => {
      for (const r of view.regions) {
        expect(inRange(r.grain, { min: -180, max: 180 })).toBe(true);
        expect(inRange(r.shade, { min: 0, max: 1 })).toBe(true);
        expect(['none', 'flare', 'drape']).toContain(r.warp.type);
        if (r.warp.type === 'flare') {
          expect(inRange(r.warp.spread, { min: 0, max: 1 })).toBe(true);
          r.warp.apex.forEach((v) =>
            expect(inRange(v, { min: 0, max: ARTBOARD.width })).toBe(true),
          );
        }
        if (r.warp.type === 'drape') {
          expect(inRange(r.warp.amount, { min: 0, max: 1 })).toBe(true);
          expect(inRange(r.warp.angle, { min: -180, max: 180 })).toBe(true);
        }
      }
      for (const f of view.folds) {
        expect(['valley', 'ridge']).toContain(f.kind);
        expect(inRange(f.strength, { min: 0, max: 1 })).toBe(true);
        expect(inRange(f.width, { min: 1, max: 200 })).toBe(true);
        expect(flattenBuiltPath(f.path)[0].points.length).toBeGreaterThan(1);
      }
      view.seams.forEach((d) => expect(flattenBuiltPath(d).length).toBeGreaterThan(0));
      for (const d of view.details) {
        expect(['button', 'line', 'dart', 'pleat', 'tie']).toContain(d.kind);
        if (d.kind === 'button') {
          expect(inRange(d.r, { min: 1, max: 30 })).toBe(true);
          expect(inRange(d.x, { min: 0, max: ARTBOARD.width })).toBe(true);
          expect(inRange(d.y, { min: 0, max: ARTBOARD.height })).toBe(true);
        } else expect(flattenBuiltPath(d.path).length).toBeGreaterThan(0);
      }
    });
  });
});

describe('garment defaults (the original design)', () => {
  it('reference only existing regions, slots and required motifs, with values inside LIMITS', () => {
    for (const g of GARMENTS) {
      const { palette, regions, borders, fabric } = g.defaults;
      expect(palette.length).toBeGreaterThan(0);
      expect(palette.length).toBeLessThanOrEqual(CAPS.paletteSize);
      palette.forEach((c) => expect(c).toMatch(HEX));
      expect(TEXTURE_IDS).toContain(fabric.textureId);
      expect(inRange(fabric.intensity, LIMITS.textureIntensity)).toBe(true);
      for (const [rid, style] of Object.entries(regions)) {
        expect(
          g.regions.some((m) => m.id === rid),
          `${g.id} default region ${rid}`,
        ).toBe(true);
        expect(style.color).toMatch(HEX);
        expect(inRange(style.opacity, LIMITS.regionOpacity)).toBe(true);
        expect(style.prints.length).toBeLessThanOrEqual(CAPS.printLayersPerRegion);
        for (const p of style.prints) {
          expect(REQUIRED_MOTIFS).toContain(p.source.motifId);
          expect(REPEAT_IDS).toContain(p.repeat);
          expect(BLEND_IDS).toContain(p.blend);
          expect(inRange(p.size, LIMITS.printSize)).toBe(true);
          expect(inRange(p.spacingX, LIMITS.printSpacing)).toBe(true);
          expect(inRange(p.spacingY, LIMITS.printSpacing)).toBe(true);
          expect(inRange(p.rotation, LIMITS.printRotation)).toBe(true);
          expect(inRange(p.angle, LIMITS.printAngle)).toBe(true);
          expect(inRange(p.offsetX, LIMITS.printOffset)).toBe(true);
          expect(inRange(p.offsetY, LIMITS.printOffset)).toBe(true);
          expect(inRange(p.opacity, LIMITS.opacity)).toBe(true);
          expect(inRange(p.scatter.density, LIMITS.scatterDensity)).toBe(true);
          expect(inRange(p.scatter.jitter, LIMITS.scatterJitter)).toBe(true);
          expect(inRange(p.radial.count, LIMITS.radialCount)).toBe(true);
          expect(inRange(p.radial.rings, LIMITS.radialRings)).toBe(true);
          [p.single.x, p.single.y, p.radial.cx, p.radial.cy].forEach((v) =>
            expect(inRange(v, { min: 0, max: 1 })).toBe(true),
          );
          Object.values(p.colors).forEach((c) => expect(c).toMatch(HEX));
        }
      }
      expect(Object.keys(regions).length).toBeGreaterThan(0);
      const mainRegion = Object.values(regions).find((s) => s.prints.length > 0);
      expect(mainRegion, `${g.id} has a printed main region`).toBeDefined();
      expect(Object.values(borders).some((b) => b.visible)).toBe(true);
      for (const [slot, style] of Object.entries(borders)) {
        expect(
          g.borders.some((m) => m.id === slot),
          `${g.id} default border ${slot}`,
        ).toBe(true);
        expect(inRange(style.width, LIMITS.borderWidth)).toBe(true);
        expect(inRange(style.opacity, LIMITS.opacity)).toBe(true);
        if (style.background !== null) expect(style.background).toMatch(HEX);
        for (const l of [style.lines.outer, style.lines.inner]) {
          expect(l.color).toMatch(HEX);
          expect(inRange(l.width, LIMITS.borderLineWidth)).toBe(true);
          expect(inRange(l.inset, LIMITS.borderLineInset)).toBe(true);
        }
        expect(style.layers.length).toBeLessThanOrEqual(CAPS.borderLayers);
        for (const layer of style.layers) {
          expect(['motif', 'strip']).toContain(layer.mode);
          expect(REQUIRED_MOTIFS).toContain(layer.source.motifId);
          expect(BORDER_ARRANGEMENTS.map((a) => a.id)).toContain(layer.arrangement);
          expect(inRange(layer.size, LIMITS.borderMotifSize)).toBe(true);
          expect(inRange(layer.spacing, LIMITS.borderMotifSpacing)).toBe(true);
          expect(inRange(layer.offset, LIMITS.borderMotifOffset)).toBe(true);
          expect(inRange(layer.rotation, LIMITS.printRotation)).toBe(true);
          expect(inRange(layer.opacity, LIMITS.opacity)).toBe(true);
        }
      }
    }
  });

  it('use motifs that exist in the motif library', () => {
    const used = GARMENTS.flatMap((g) => [
      ...Object.values(g.defaults.regions).flatMap((s) => s.prints.map((p) => p.source.motifId)),
      ...Object.values(g.defaults.borders).flatMap((b) => b.layers.map((l) => l.source.motifId)),
    ]);
    used.forEach((id) => expect(MOTIF_IDS).toContain(id));
  });
});

describe('lookups', () => {
  it('resolve garments, metadata and view geometry', () => {
    expect(getGarment('kurta').name).toBe('Kurta');
    expect(getGarment('nope')).toBeNull();
    expect(getGarment(undefined)).toBeNull();
    expect(getGarment({})).toBeNull();
    expect(getRegionMeta('saree', 'pallu')).toMatchObject({ id: 'pallu', group: 'drape' });
    expect(getRegionMeta('saree', 'nope')).toBeNull();
    expect(getRegionMeta('nope', 'pallu')).toBeNull();
    expect(getBorderMeta('kurta', 'sleeve-border')).toMatchObject({ id: 'sleeve-border' });
    const kurta = getGarment('kurta');
    expect(getViewRegion(kurta, 'front', 'placket').path).toMatch(/^M /);
    expect(getViewRegion('kurta', 'back', 'placket')).toBeNull();
    expect(getViewRegion(kurta, 'side', 'placket')).toBeNull();
    expect(getViewRegion(null, 'front', 'placket')).toBeNull();
    expect(getViewBorders(kurta, 'front', 'sleeve-border')).toHaveLength(2);
    expect(getViewBorders('kurta', 'front', 'nope')).toEqual([]);
  });
});
