import { describe, expect, it } from 'vitest';
import { COLOR_SLOTS, MOTIF_CATEGORIES } from '@/constants';
import { MOTIFS, MOTIF_IDS, getMotif, motifsByCategory, searchMotifs } from '@/assets/motifs';

const REQUIRED = {
  ajrakh: ['ajrakh-eight-point-star', 'ajrakh-rosette', 'ajrakh-jaal-lattice', 'ajrakh-mihrab', 'ajrakh-chevron', 'ajrakh-trefoil', 'ajrakh-carnation-roundel', 'ajrakh-star-in-square', 'ajrakh-dot-grid', 'ajrakh-kangura', 'ajrakh-quatrefoil', 'ajrakh-hexagram'],
  kalamkari: ['kalamkari-lotus', 'kalamkari-tree-of-life', 'kalamkari-peacock', 'kalamkari-parrot', 'kalamkari-flowering-vine', 'kalamkari-mango-leaf', 'kalamkari-bird-on-branch', 'kalamkari-lotus-pond', 'kalamkari-tendril-scroll', 'kalamkari-bud-spray', 'kalamkari-kalash', 'kalamkari-elephant'],
  floral: ['floral-marigold', 'floral-rose-buta', 'floral-jasmine-spray', 'floral-lily', 'floral-daisy-medallion', 'floral-hibiscus', 'floral-leaf-sprig', 'floral-bloom-roundel'],
  paisley: ['paisley-buta', 'paisley-keri', 'paisley-ambi', 'paisley-twin', 'paisley-vine', 'paisley-feather', 'paisley-mughal', 'paisley-droplet'],
  geometric: ['geometric-diamond-lattice', 'geometric-chevron-stripe', 'geometric-dot', 'geometric-ogee', 'geometric-hexagon', 'geometric-stripe', 'geometric-checker', 'geometric-zigzag'],
};
const MINIMUM = { ajrakh: 12, kalamkari: 12, floral: 8, paisley: 8, geometric: 8 };
const HEX = /^#[0-9a-f]{6}$/i;
const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/**
 * Strict SVG path-data parser: only commands and numbers, correct argument counts, starts with M.
 * Returns absolute coordinates of every point for bounds checks (our data is absolute M/L/C/Z).
 */
function parsePathData(d) {
  const tokens = d.match(/[MLHVCSQTAZmlhvcsqtaz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  const rebuilt = d.replace(/[MLHVCSQTAZmlhvcsqtaz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?|[\s,]+/g, '');
  if (rebuilt.length > 0) throw new Error(`unexpected characters "${rebuilt.slice(0, 20)}"`);
  if (!/^[Mm]$/.test(tokens[0] ?? '')) throw new Error('path must start with M');
  const points = [];
  let i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i];
    if (!/^[A-Za-z]$/.test(cmd)) throw new Error(`expected a command at token ${i}, got ${cmd}`);
    const n = ARGS[cmd.toUpperCase()];
    i += 1;
    if (n === 0) continue;
    let groups = 0;
    while (i < tokens.length && !/^[A-Za-z]$/.test(tokens[i])) {
      const args = tokens.slice(i, i + n).map(Number);
      if (args.length < n || args.some((v) => !Number.isFinite(v))) throw new Error(`bad arguments for ${cmd}`);
      for (let k = 0; k + 1 < args.length; k += 2) points.push([args[k], args[k + 1]]);
      i += n;
      groups += 1;
    }
    if (groups === 0) throw new Error(`${cmd} without arguments`);
  }
  return points;
}

describe('motif library', () => {
  it('contains every required motif id', () => {
    for (const ids of Object.values(REQUIRED)) for (const id of ids) expect(getMotif(id), id).not.toBeNull();
  });

  it('meets the minimum count per category and has unique ids', () => {
    for (const [category, min] of Object.entries(MINIMUM)) expect(motifsByCategory(category).length).toBeGreaterThanOrEqual(min);
    expect(new Set(MOTIF_IDS).size).toBe(MOTIFS.length);
    expect(MOTIF_IDS).toEqual(MOTIFS.map((m) => m.id));
  });

  it('orders MOTIFS by category', () => {
    const order = MOTIF_CATEGORIES.map((c) => c.id);
    const seen = MOTIFS.map((m) => order.indexOf(m.category));
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
  });

  describe.each(MOTIFS.map((m) => [m.id, m]))('%s', (id, motif) => {
    it('has complete metadata', () => {
      expect(id).toMatch(/^[a-z]+(-[a-z0-9]+)+$/);
      expect(id.startsWith(`${motif.category}-`)).toBe(true);
      expect(motif.name.length).toBeGreaterThan(2);
      expect(motif.tags.length).toBeGreaterThan(2);
      motif.tags.forEach((t) => expect(typeof t).toBe('string'));
      expect(motif.origin.length).toBeGreaterThan(20);
      expect(motif.size).toHaveLength(2);
      motif.size.forEach((v) => expect(v).toBeGreaterThan(0));
      if (motif.tileable) expect(motif.size[0]).toBe(motif.size[1]);
    });

    it('defines all four default colour slots as hex', () => {
      expect(Object.keys(motif.defaultColors).sort()).toEqual([...COLOR_SLOTS].sort());
      for (const slot of COLOR_SLOTS) expect(motif.defaultColors[slot]).toMatch(HEX);
    });

    it('has non-empty, valid path data inside its viewBox', () => {
      const [w, h] = motif.size;
      // Tiles draw edge ornaments whole (the neighbouring tile completes them), so they may spill.
      const slackX = motif.continuous ? w * 0.35 : 3;
      const slackY = motif.tileable ? h * 0.35 : 3;
      expect(motif.shapes.length).toBeGreaterThan(0);
      for (const shape of motif.shapes) {
        expect(shape.d.length).toBeGreaterThan(5);
        const points = parsePathData(shape.d);
        expect(points.length).toBeGreaterThan(1);
        for (const [x, y] of points) {
          expect(x).toBeGreaterThanOrEqual(-slackX);
          expect(x).toBeLessThanOrEqual(w + slackX);
          expect(y).toBeGreaterThanOrEqual(-slackY);
          expect(y).toBeLessThanOrEqual(h + slackY);
        }
      }
    });

    it('uses only colour slots and sane paint properties', () => {
      for (const shape of motif.shapes) {
        expect([...COLOR_SLOTS, 'none']).toContain(shape.fill);
        if (shape.stroke !== undefined) {
          expect([...COLOR_SLOTS, 'none']).toContain(shape.stroke);
          expect(shape.strokeWidth).toBeGreaterThan(0);
          expect(shape.strokeWidth).toBeLessThan(Math.max(...motif.size) / 10);
        }
        if (shape.fill === 'none') expect(shape.stroke).toBeDefined();
        if (shape.opacity !== undefined) {
          expect(shape.opacity).toBeGreaterThan(0);
          expect(shape.opacity).toBeLessThanOrEqual(1);
        }
        if (shape.fillRule !== undefined) expect(['nonzero', 'evenodd']).toContain(shape.fillRule);
      }
    });

    it('keeps its path data within a sensible budget', () => {
      const bytes = motif.shapes.reduce((n, s) => n + s.d.length, 0);
      expect(bytes).toBeLessThan(120_000);
    });

    it('is frozen', () => {
      expect(Object.isFrozen(motif)).toBe(true);
      expect(Object.isFrozen(motif.shapes[0])).toBe(true);
      expect(Object.isFrozen(motif.defaultColors)).toBe(true);
    });
  });
});

describe('lookups and search', () => {
  it('returns null for unknown or non-string ids', () => {
    expect(getMotif('nope')).toBeNull();
    expect(getMotif(undefined)).toBeNull();
    expect(getMotif({})).toBeNull();
  });

  it('returns an empty list for an unknown category', () => {
    expect(motifsByCategory('baroque')).toEqual([]);
  });

  it('finds motifs by name, tag and category, all words required', () => {
    expect(searchMotifs('lotus').map((m) => m.id)).toEqual(expect.arrayContaining(['kalamkari-lotus', 'kalamkari-lotus-pond']));
    expect(searchMotifs('peacock')[0].id).toMatch(/peacock/);
    expect(searchMotifs('kalamkari lotus').every((m) => m.category === 'kalamkari')).toBe(true);
    expect(searchMotifs('jaal')[0].id).toBe('ajrakh-jaal-lattice');
    expect(searchMotifs('zzzz-no-such')).toEqual([]);
  });

  it('treats empty or junk queries safely', () => {
    expect(searchMotifs('')).toHaveLength(MOTIFS.length);
    expect(searchMotifs(null)).toHaveLength(MOTIFS.length);
    expect(searchMotifs('  <script>  ')).toEqual([]);
  });
});
