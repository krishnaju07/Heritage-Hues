/*
 * Nilaya Creative logo mark: a charcoal door frame with a terracotta door swung
 * open inside it ("an invitation to embrace new possibilities"). Geometry traced
 * from the official logo (frame 454 x 444). Every use reads these paths: favicon,
 * lockups, the loading mark and the open-door transitions.
 */
export const DOOR_MARK = Object.freeze({
  viewBox: '0 0 454 444',
  width: 454,
  height: 444,
  colors: Object.freeze({ frame: '#2f2c27', door: '#b05c37' }),
  /** Frame: left post, lintel and right post, open at the threshold. */
  frame: 'M0 0H454V444H414V42H42V444H0Z',
  /** Threshold shadow at the foot of the left post. */
  threshold: 'M42 409L182 412L72 444L42 444Z',
  /** The opened door leaf in perspective, hinged on the right post. */
  door: 'M214 136L414 46L414 444L214 406Z',
  /** The doorway (inside of the frame), the reveal area for door transitions. */
  opening: Object.freeze({ x: 42, y: 42, width: 372, height: 402 }),
});

export const NILAYA = Object.freeze({
  wordmark: 'nilaya creative',
  tagline: 'rough becomes remarkable',
});

/** Brand meaning from the client's sheet (About / footer copy). */
export const DOOR_VALUES = Object.freeze([
  { title: 'Breaking boundaries', text: 'Moving beyond conventional thinking and ideas.' },
  { title: 'Openness', text: 'Making room for fresh ideas and perspectives.' },
  { title: 'Possibilities', text: 'Leaving space for new directions and creative exploration.' },
]);
