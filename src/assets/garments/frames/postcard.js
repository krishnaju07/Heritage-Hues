/*
 * Postcard (6 × 4 in): a landscape card. Print Archive 07, the lime field
 * with one band of black cartouches and facing peacocks running across the
 * card, edged with the Ajrakh hexagram band on iron black. Palette: Look 03
 * "Botanical Suiting", which wears that print.
 */
import { frameDefaults, storyPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';

const bounds = frameBounds('postcard');

export const postcard = defineFrame({
  id: 'frame-postcard',
  name: 'Postcard',
  formatId: 'postcard',
  sizeLabel: '6 × 4 in',
  description: 'A landscape card to send, pin or keep in a journal.',
  bounds,
  views: frameViews({ bounds }),
  defaults: frameDefaults({
    print: 'archive-07',
    border: 'ajrakh-hexagram-band',
    palette: storyPalette('look-03-botanical-suiting'),
  }),
});
