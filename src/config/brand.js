/*
 * Brand and feature switches (docs/DECISIONS.md 13–15). Change names here;
 * no screen hard-codes them.
 */
export const BRAND = Object.freeze({
  umbrella: 'Nilaya Creative',
  product: 'Heritage Hues',
  studio: 'Atelier',
  lockup: 'by Nilaya Creative',
  tagline: 'A collection of traditional fabric arts, blended.',
  lookbook: 'Hues Collection 1',
  lookbookTitle: 'Where Ajrakh Meets Kalamkari',
  designer: 'Rupa V',
  /** Printed on every downloaded keepsake and shown when downloading (client copy). */
  keepsakeSignature: 'The inspiration is ours. The expression is yours.',
});

/** Full page-title suffix, e.g. "Collections — Heritage Hues by Nilaya Creative". */
export const TITLE_SUFFIX = `${BRAND.product} ${BRAND.lockup}`;

/*
 * Launch configuration (client trial, 1–2 months): every digital keepsake is a
 * free, open download. The print-ready 300 dpi PDF keepsakes are built but
 * switched off until a payment provider is chosen; there is no email gate.
 */
export const FEATURES = Object.freeze({
  /** Visitors customise keepsake frames, not garments (docs/EXPERIENCE.md). */
  garmentStudio: false,
  emailGate: false,
  printReadyKeepsakes: false,
  payments: false,
});
