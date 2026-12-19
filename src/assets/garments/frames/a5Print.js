/*
 * A5 art print (148 × 210 mm): a gallery print with an arched window, the
 * mihrab of Ajrakh and the temple cloth of Kalamkari. Print Archive 01, the
 * coral medallion lattice, surrounds an ivory arch that holds a Kalamkari
 * tree of life, edged with the flowering vine and a zari line round the arch.
 * No look wears this print, so the palette is gathered from the print and the
 * border.
 */
import { dyed, print } from '../_build/defaults.js';
import { frameDefaults, presetPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';
import { archOutline, insetRect } from './_build/shapes.js';

const bounds = frameBounds('a5-print');
const side = Math.round(bounds.width * 0.14);
const opening = insetRect(bounds, {
  top: Math.round(bounds.width * 0.15),
  right: side,
  bottom: Math.round(bounds.width * 0.19),
  left: side,
});
const rise = Math.round(opening.width * 0.55);

const PRINT = 'archive-01';
const BORDER = 'kalamkari-vine-border';
const IVORY = '#f6ecdc';

export const a5Print = defineFrame({
  id: 'frame-a5-print',
  name: 'A5 art print',
  formatId: 'a5-print',
  sizeLabel: '148 × 210 mm',
  description: 'A gallery-style art print with an arched window, for a medium frame.',
  bounds,
  views: frameViews({ bounds, panel: archOutline(opening, rise) }),
  defaults: frameDefaults({
    print: PRINT,
    border: BORDER,
    palette: presetPalette(PRINT, BORDER),
    panel: dyed(IVORY, [
      print('kalamkari-tree-of-life', {
        repeat: 'single',
        size: 580,
        single: { x: 0.5, y: 0.56 },
        colors: { primary: '#e85a4e', secondary: '#f48a6e', accent: '#f5b81a', ink: '#5a2a1a' },
      }),
    ]),
    panelBorder: 'classic-zari-line',
  }),
});
