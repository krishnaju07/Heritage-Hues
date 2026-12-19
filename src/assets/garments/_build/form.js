/*
 * The invisible dress form every garment is drawn on (garment units, screen-left
 * half, before vertical centring). One shared form keeps all ten garments at the
 * same scale, about 8.8 units per centimetre: prints and borders keep their
 * physical size when a design moves from one garment to another.
 */
export const FORM = Object.freeze({
  /** Side neck point. */
  snp: Object.freeze([538, 120]),
  /** Centre-back neck. */
  cbNeckY: 134,
  /** Centre-front jewel neckline. */
  cfNeckY: 182,
  /** Shoulder point (set-in sleeve seam). */
  shoulder: Object.freeze([430, 158]),
  /** Underarm of a fitted armhole. */
  underarm: Object.freeze([444, 300]),
  bustY: 330,
  waistY: 472,
  highHipY: 560,
  hipY: 648,
  kneeY: 980,
  ankleY: 1330,
  floorY: 1392,
});
