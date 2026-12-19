/*
 * Mini print (5 × 7 in): a portrait print for a small frame, with an inner
 * mount window weighted towards the bottom, as a framer cuts a mount. Print
 * Archive 02, the purple ogee damask, forms the mount between an ivory lotus
 * edge and an ivory window that holds one Kalamkari peacock inside a zari
 * line. Palette: Look 08 "Nocturne Drape", which wears that print.
 */
import { dyed, print } from '../_build/defaults.js';
import { frameDefaults, storyPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';
import { insetRect, rectOutline } from './_build/shapes.js';

const bounds = frameBounds('mini-print');
/* A generous mount: the damask shows as a full surround between the edge band and the window. */
const side = Math.round(bounds.width * 0.2);
const opening = insetRect(bounds, { top: side, right: side, bottom: Math.round(bounds.width * 0.26), left: side });

const IVORY = '#f3ead8';

export const miniPrint = defineFrame({
  id: 'frame-mini-print',
  name: 'Mini print',
  formatId: 'mini-print',
  sizeLabel: '5 × 7 in',
  description: 'A portrait print with a mount window, made for a small frame on a desk or a shelf.',
  bounds,
  views: frameViews({ bounds, panel: rectOutline(opening) }),
  defaults: frameDefaults({
    print: 'archive-02',
    border: 'kalamkari-lotus-border',
    palette: storyPalette('look-08-nocturne-drape'),
    panel: dyed(IVORY, [
      print('kalamkari-peacock', {
        repeat: 'single',
        size: Math.round(opening.width * 0.68),
        colors: { primary: '#e0387f', secondary: '#36b0a3', accent: '#2f63c4', ink: '#3a2148' },
      }),
    ]),
    panelBorder: 'classic-zari-line',
  }),
});
