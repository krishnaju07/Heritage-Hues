import { Flower2, Frame, Grid3x3, Layers, Palette } from 'lucide-react';

/*
 * The five creative building blocks of the frame studio (docs/EXPERIENCE.md §0),
 * in the client's order and with the client's exact copy. editorStore only
 * knows the garment library's tab ids, so each block borrows one of them as
 * its `storeTab`; frameBlockForTab maps any stored tab back to a block (motif
 * categories and the garment tab open Motifs), so code that opens the library
 * on a motif family still lands on the right block.
 */

/**
 * @typedef {object} FrameBlock
 * @property {'motifs'|'colours'|'borders'|'prints'|'composition'} id
 * @property {string} label        rail tooltip and section strip
 * @property {string} title        panel heading (client copy)
 * @property {string} description  shown under the title and in the coach marks (client copy)
 * @property {string} storeTab     editorStore.libraryTab value that shows this block
 * @property {import('react').ComponentType<any>} icon
 */

/** @type {readonly FrameBlock[]} */
export const FRAME_BLOCKS = Object.freeze([
  {
    id: 'motifs',
    label: 'Motifs',
    title: 'Motifs',
    description: 'Choose individual floral, geometric and heritage-inspired elements.',
    storeTab: 'ajrakh',
    icon: Flower2,
  },
  {
    id: 'colours',
    label: 'Colour stories',
    title: 'Colour stories',
    description: 'Experiment with indigo, ochre, terracotta and other palettes.',
    storeTab: 'textures',
    icon: Palette,
  },
  {
    id: 'borders',
    label: 'Borders',
    title: 'Borders',
    description: 'Add, remove or replace decorative borders.',
    storeTab: 'borders',
    icon: Frame,
  },
  {
    id: 'prints',
    label: 'Prints',
    title: 'Prints',
    description: 'Mix and match different patterns.',
    storeTab: 'prints',
    icon: Grid3x3,
  },
  {
    id: 'composition',
    label: 'Composition',
    title: 'Composition',
    description: 'Arrange elements and see your interpretation come alive.',
    storeTab: 'uploads',
    icon: Layers,
  },
]);

const BY_STORE_TAB = new Map(FRAME_BLOCKS.map((b) => [b.storeTab, b]));
const BY_ID = new Map(FRAME_BLOCKS.map((b) => [b.id, b]));

/**
 * The block an editorStore.libraryTab value shows (unknown tabs show Motifs).
 * @param {string|null|undefined} tab
 * @returns {FrameBlock}
 */
export function frameBlockForTab(tab) {
  return BY_STORE_TAB.get(tab) ?? FRAME_BLOCKS[0];
}

/**
 * @param {string} id  block id
 * @returns {FrameBlock|null}
 */
export function getFrameBlock(id) {
  return BY_ID.get(id) ?? null;
}
