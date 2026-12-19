// Control characters and lone surrogates break XML/SVG serialisation and file names.
// Matching them is the point of this pattern, so the rule is disabled for this line only.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g;

/** Trim, strip control characters, collapse whitespace and cap length. */
export function sanitizeText(value, maxLength = 120) {
  if (typeof value !== 'string') return '';
  const clean = value.replace(CONTROL_CHARS, '').replace(/\s+/g, ' ').trim();
  const wellFormed = typeof clean.toWellFormed === 'function' ? clean.toWellFormed() : clean;
  return wellFormed.slice(0, maxLength);
}

/** Multi-line variant: keeps line breaks (descriptions, notes). */
export function sanitizeMultiline(value, maxLength = 2000) {
  if (typeof value !== 'string') return '';
  const clean = value.replace(CONTROL_CHARS, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const wellFormed = typeof clean.toWellFormed === 'function' ? clean.toWellFormed() : clean;
  return wellFormed.slice(0, maxLength);
}
