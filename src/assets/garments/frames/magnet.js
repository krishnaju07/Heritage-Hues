/*
 * Magnet (3 × 3 in): a square tile with softly rounded corners (about 4 mm,
 * as a die-cut fridge magnet). Print Archive 06, the multicolour star tile,
 * inside the Ajrakh kangura battlement. Palette: Look 02 "Gilded Tailoring".
 */
import { frameDefaults, storyPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';

const bounds = frameBounds('magnet');
const corner = Math.round(bounds.width * 0.055);

export const magnet = defineFrame({
  id: 'frame-magnet',
  name: 'Magnet',
  formatId: 'magnet',
  sizeLabel: '3 × 3 in',
  description: 'A square keepsake with softly rounded corners, for the fridge or a pin board.',
  bounds,
  views: frameViews({ bounds, corner }),
  defaults: frameDefaults({
    print: 'archive-06',
    border: 'ajrakh-kangura-border',
    palette: storyPalette('look-02-gilded-tailoring'),
  }),
});
