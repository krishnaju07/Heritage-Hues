/*
 * Social card (1080 × 1350 px): a 4:5 post. Print Archive 09, the purple
 * damask field with one band of flame paisleys, edged with that band's own
 * aubergine paisley border. No look wears this print, so the palette is
 * gathered from the print and the border.
 */
import { frameDefaults, presetPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';

const bounds = frameBounds('social-card');
const PRINT = 'archive-09';
const BORDER = 'kalamkari-paisley-aubergine';

export const social = defineFrame({
  id: 'frame-social',
  name: 'Social card',
  formatId: 'social-card',
  sizeLabel: '1080 × 1350 px',
  description: 'A 4:5 post for sharing your design.',
  bounds,
  views: frameViews({ bounds }),
  defaults: frameDefaults({ print: PRINT, border: BORDER, palette: presetPalette(PRINT, BORDER) }),
});
