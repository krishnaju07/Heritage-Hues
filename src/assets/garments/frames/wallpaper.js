/*
 * Phone wallpaper (1290 × 2796 px): a phone screen. The lock-screen clock and
 * date sit in the top quarter, so a faint guide marks that zone (front only,
 * `guide: true`: it helps while designing and is not part of the keepsake).
 * Print Archive 05, one radial medallion on black, leaves the clock area calm.
 * Palette: Look 10 "Mehfil Bloom", which wears that print.
 */
import { line } from '../_build/define.js';
import { frameDefaults, storyPalette } from './_build/defaults.js';
import { defineFrame, frameBounds, frameViews } from './_build/frame.js';
import { insetRect, outlinePath, rectOutline } from './_build/shapes.js';

const bounds = frameBounds('wallpaper');

/** Date and time of a lock screen: roughly 9 % to 25 % of the screen height, inset from the sides. */
const clockZone = insetRect(bounds, {
  top: bounds.height * 0.09,
  bottom: bounds.height * 0.75,
  left: bounds.width * 0.14,
  right: bounds.width * 0.14,
});
const clockHint = { ...line(outlinePath(rectOutline(clockZone, clockZone.height * 0.22))), guide: true };

export const wallpaper = defineFrame({
  id: 'frame-wallpaper',
  name: 'Phone wallpaper',
  formatId: 'wallpaper',
  sizeLabel: '1290 × 2796 px',
  description: 'Lock and home screen; the clock area is left calm.',
  bounds,
  views: frameViews({ bounds, details: { front: [clockHint] } }),
  defaults: frameDefaults({
    print: 'archive-05',
    border: 'classic-zari-line',
    palette: storyPalette('look-10-mehfil-bloom'),
  }),
});
