import { describe, expect, it } from 'vitest';
import { LIBRARY_TABS } from '@/stores';
import { FRAME_BLOCKS, frameBlockForTab, getFrameBlock } from './frameBlocks.js';

describe('frame building blocks', () => {
  it('are the five blocks in the client order with the client copy', () => {
    expect(FRAME_BLOCKS.map((b) => [b.title, b.description])).toEqual([
      ['Motifs', 'Choose individual floral, geometric and heritage-inspired elements.'],
      ['Colour stories', 'Experiment with indigo, ochre, terracotta and other palettes.'],
      ['Borders', 'Add, remove or replace decorative borders.'],
      ['Prints', 'Mix and match different patterns.'],
      ['Composition', 'Arrange elements and see your interpretation come alive.'],
    ]);
  });

  it('each live under a distinct tab the editor store accepts', () => {
    const tabs = FRAME_BLOCKS.map((b) => b.storeTab);
    expect(new Set(tabs).size).toBe(tabs.length);
    for (const tab of tabs) expect(LIBRARY_TABS).toContain(tab);
  });

  it('maps every stored tab back to a block (motif families and garments open Motifs)', () => {
    for (const block of FRAME_BLOCKS) expect(frameBlockForTab(block.storeTab)).toBe(block);
    for (const tab of ['garments', 'kalamkari', 'floral', 'paisley', 'geometric', undefined]) {
      expect(frameBlockForTab(tab).id).toBe('motifs');
    }
    expect(getFrameBlock('prints').storeTab).toBe('prints');
    expect(getFrameBlock('nope')).toBeNull();
  });
});
