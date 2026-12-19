/*
 * Bookmark (2 × 6 in): a tall strip with a punched tassel hole below the top
 * border. Dressed in Print Archive 08, the cream paisley stripe, whose columns
 * of crowned ambis run with the length of the strip, edged with the Kalamkari
 * tendril scroll. Palette: Look 04 "Crimson Lattice", which wears that print.
 */
import { button } from '../_build/define.js';
import { frameDefaults, storyPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';

const bounds = frameBounds('bookmark');
const cx = bounds.x + bounds.width / 2;

/** About 4.5 mm across on the printed strip, centred 11 mm below the top edge. */
const tasselHole = () => ({
  ...button(cx, Math.round(bounds.y + bounds.width * 0.22), Math.round(bounds.width * 0.045)),
  hole: true,
});

export const bookmark = defineFrame({
  id: 'frame-bookmark',
  name: 'Bookmark',
  formatId: 'bookmark',
  sizeLabel: '2 × 6 in',
  description: 'A slim marker for the book you are reading, with a tassel hole.',
  bounds,
  views: frameViews({ bounds, details: { front: [tasselHole()], back: [tasselHole()] } }),
  defaults: frameDefaults({
    print: 'archive-08',
    border: 'kalamkari-tendril-border',
    palette: storyPalette('look-04-crimson-lattice'),
  }),
});
