import { describe, expect, it } from 'vitest';
import {
  defaultDesignFileBase,
  defaultKeepsakeFileBase,
  keepsakePackFileBase,
  sanitizeFileBase,
  toFileName,
} from './fileNames.js';

describe('sanitizeFileBase', () => {
  it('turns typed names into portable kebab-case without an extension', () => {
    expect(sanitizeFileBase('  My Indigo Kurta.PNG ')).toBe('my-indigo-kurta');
    expect(sanitizeFileBase('Pallu / border: v2')).toBe('pallu-border-v2');
  });

  it('strips path traversal and control characters', () => {
    expect(sanitizeFileBase('../../etc/passwd')).toBe('etc-passwd');
    expect(sanitizeFileBase('a\u0000b\u001fc')).toBe('a-b-c');
  });

  it('folds accents and caps the length at 60 characters', () => {
    expect(sanitizeFileBase('Café Brocadé')).toBe('cafe-brocade');
    expect(sanitizeFileBase('x'.repeat(200))).toHaveLength(60);
  });

  it('falls back when nothing usable is left', () => {
    expect(sanitizeFileBase('***', 'Indigo Kurta')).toBe('indigo-kurta');
    expect(sanitizeFileBase('', '')).toBe('design');
    expect(sanitizeFileBase(null)).toBe('design');
  });
});

describe('toFileName', () => {
  it('adds the extension to a sanitised base', () => {
    expect(toFileName('Look 01', 'png')).toBe('look-01.png');
    expect(toFileName('sheets.zip', 'zip')).toBe('sheets.zip');
  });

  it('rejects extensions the studio never writes', () => {
    expect(() => toFileName('x', 'exe')).toThrow(TypeError);
  });
});

describe('defaultDesignFileBase', () => {
  const projectName = 'Indigo Kurta';

  it('names canvas and garment exports by view and resolution', () => {
    expect(defaultDesignFileBase({ projectName, target: 'canvas', viewId: 'front', scale: 2 })).toBe('indigo-kurta-front-2x');
    expect(defaultDesignFileBase({ projectName, target: 'canvas', viewId: 'both', scale: 1 })).toBe('indigo-kurta-front-back-1x');
    expect(defaultDesignFileBase({ projectName, target: 'garment', viewId: 'back', scale: 3 })).toBe('indigo-kurta-garment-back-3x');
  });

  it('names tiles, borders and motifs by what they contain', () => {
    expect(defaultDesignFileBase({ projectName, target: 'pattern-tile', regionLabel: 'Front body', pixels: 1024 })).toBe(
      'indigo-kurta-front-body-tile-1024px',
    );
    expect(defaultDesignFileBase({ projectName, target: 'border', slotLabel: 'Bottom border', scale: 2 })).toBe(
      'indigo-kurta-bottom-border-2x',
    );
    expect(defaultDesignFileBase({ projectName, target: 'motif', motifName: 'Eight-point star', pixels: 512 })).toBe(
      'eight-point-star-motif-512px',
    );
    expect(defaultDesignFileBase({ projectName, target: 'motif', motifName: 'Lotus', scale: 2 })).toBe('lotus-motif-2x');
    expect(defaultDesignFileBase({ projectName, target: 'border', slotLabel: 'Pallu', scale: 1 })).toBe('indigo-kurta-pallu-border-1x');
  });

  it('names presentations after the collection, or the look when unfiled', () => {
    expect(defaultDesignFileBase({ projectName, target: 'presentation', collectionName: 'Monsoon Edit' })).toBe(
      'monsoon-edit-presentation',
    );
    expect(defaultDesignFileBase({ projectName, target: 'presentation' })).toBe('indigo-kurta-presentation');
  });

  it('never returns an empty name', () => {
    expect(defaultDesignFileBase({ projectName: '', target: 'canvas', viewId: 'front', scale: 1 })).toBe('design-front-1x');
  });
});

describe('keepsake file names', () => {
  it('adds the format and marks print-ready files', () => {
    expect(defaultKeepsakeFileBase({ projectName: 'Indigo Kurta', formatId: 'bookmark' })).toBe('indigo-kurta-bookmark');
    expect(defaultKeepsakeFileBase({ projectName: 'Indigo Kurta', formatId: 'a5-print', tier: 'print' })).toBe(
      'indigo-kurta-a5-print-print',
    );
    expect(keepsakePackFileBase('Indigo Kurta')).toBe('indigo-kurta-keepsakes');
  });
});
