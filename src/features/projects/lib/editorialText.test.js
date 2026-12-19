import { describe, expect, it } from 'vitest';
import { coverLines, splitLastWord } from './editorialText.js';

describe('coverLines', () => {
  it('breaks the collection title as on the lookbook cover', () => {
    expect(coverLines('Where Ajrakh Meets Kalamkari')).toEqual([
      'Where',
      'Ajrakh Meets',
      'Kalamkari',
    ]);
  });
  it('keeps every middle word on the middle line', () => {
    expect(coverLines('Where the Ajrakh Meets Kalamkari')).toEqual([
      'Where',
      'the Ajrakh Meets',
      'Kalamkari',
    ]);
  });
  it('leaves short titles on one line and collapses stray spaces', () => {
    expect(coverLines('Indigo  Monsoon')).toEqual(['Indigo Monsoon']);
    expect(coverLines('  Lookbook ')).toEqual(['Lookbook']);
    expect(coverLines('')).toEqual([]);
    expect(coverLines(undefined)).toEqual([]);
  });
});

describe('splitLastWord', () => {
  it('splits off the last word for the italic beat', () => {
    expect(splitLastWord('rough becomes remarkable')).toEqual({
      lead: 'rough becomes ',
      last: 'remarkable',
    });
  });
  it('treats a single word as the beat', () => {
    expect(splitLastWord(' remarkable ')).toEqual({ lead: '', last: 'remarkable' });
    expect(splitLastWord(null)).toEqual({ lead: '', last: '' });
  });
});
