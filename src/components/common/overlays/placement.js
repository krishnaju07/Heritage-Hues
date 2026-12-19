/*
 * Anchored overlay placement with flip and shift (no dependency). Pure maths
 * on viewport rectangles so it is easy to test.
 */

/** @typedef {'top' | 'bottom' | 'left' | 'right'} Side */
/** @typedef {'start' | 'center' | 'end'} Align */
/** @typedef {{ x: number, y: number, width: number, height: number }} Rect */

const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const SIDES = ['top', 'bottom', 'left', 'right'];
const ALIGNS = ['start', 'center', 'end'];

const isVertical = (side) => side === 'top' || side === 'bottom';
const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

/** Free space between the anchor and the viewport edge on a side. */
function spaceOn(side, anchor, viewport) {
  switch (side) {
    case 'top':
      return anchor.y;
    case 'bottom':
      return viewport.height - (anchor.y + anchor.height);
    case 'left':
      return anchor.x;
    default:
      return viewport.width - (anchor.x + anchor.width);
  }
}

function alignAlong(start, length, size, align, alignOffset) {
  if (align === 'start') return start + alignOffset;
  if (align === 'end') return start + length - size - alignOffset;
  return start + length / 2 - size / 2 + alignOffset;
}

function coordinatesFor(side, align, anchor, floating, offset, alignOffset) {
  if (isVertical(side)) {
    return {
      x: alignAlong(anchor.x, anchor.width, floating.width, align, alignOffset),
      y: side === 'bottom' ? anchor.y + anchor.height + offset : anchor.y - offset - floating.height,
    };
  }
  return {
    x: side === 'right' ? anchor.x + anchor.width + offset : anchor.x - offset - floating.width,
    y: alignAlong(anchor.y, anchor.height, floating.height, align, alignOffset),
  };
}

/**
 * Position a floating box next to an anchor inside the viewport.
 *
 * @param {object} input
 * @param {Rect} input.anchor                 anchor rect in viewport coordinates
 * @param {{ width: number, height: number }} input.floating
 * @param {{ width: number, height: number }} input.viewport
 * @param {Side} [input.side='bottom']        preferred side
 * @param {Align} [input.align='center']
 * @param {number} [input.offset=6]           gap between anchor and box
 * @param {number} [input.alignOffset=0]      nudge along the anchor edge
 * @param {number} [input.padding=8]          minimum distance to the viewport edge
 * @param {boolean} [input.flip=true]         use the opposite side when it has more room
 * @param {boolean} [input.shift=true]        slide along the edge to stay on screen
 * @returns {{ x: number, y: number, side: Side, align: Align, availableWidth: number, availableHeight: number }}
 */
export function computePlacement({
  anchor,
  floating,
  viewport,
  side = 'bottom',
  align = 'center',
  offset = 6,
  alignOffset = 0,
  padding = 8,
  flip = true,
  shift = true,
}) {
  const preferredSide = SIDES.includes(side) ? side : 'bottom';
  const finalAlign = ALIGNS.includes(align) ? align : 'center';
  let finalSide = preferredSide;

  if (flip) {
    const needed = (isVertical(preferredSide) ? floating.height : floating.width) + offset + padding;
    const room = spaceOn(preferredSide, anchor, viewport);
    const oppositeRoom = spaceOn(OPPOSITE[preferredSide], anchor, viewport);
    if (room < needed && oppositeRoom > room) finalSide = OPPOSITE[preferredSide];
  }

  let { x, y } = coordinatesFor(finalSide, finalAlign, anchor, floating, offset, alignOffset);
  if (shift) {
    // Cross axis first, then the main axis as a last resort (overlapping the
    // anchor is better than leaving the screen).
    x = clamp(x, padding, viewport.width - floating.width - padding);
    y = clamp(y, padding, viewport.height - floating.height - padding);
  }

  const mainRoom = Math.max(0, spaceOn(finalSide, anchor, viewport) - offset - padding);
  return {
    x: Math.round(x),
    y: Math.round(y),
    side: finalSide,
    align: finalAlign,
    availableWidth: isVertical(finalSide) ? Math.max(0, viewport.width - padding * 2) : mainRoom,
    availableHeight: isVertical(finalSide) ? mainRoom : Math.max(0, viewport.height - padding * 2),
  };
}

/** CSS transform-origin that makes an overlay grow out of its anchor. */
export function transformOriginFor(side, align) {
  const cross = align === 'start' ? 'left' : align === 'end' ? 'right' : 'center';
  const crossVertical = align === 'start' ? 'top' : align === 'end' ? 'bottom' : 'center';
  switch (side) {
    case 'top':
      return `${cross} bottom`;
    case 'bottom':
      return `${cross} top`;
    case 'left':
      return `right ${crossVertical}`;
    default:
      return `left ${crossVertical}`;
  }
}
