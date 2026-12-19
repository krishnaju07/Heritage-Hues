/*
 * Original line drawing of an Ajrakh eight-point star medallion (two
 * interlaced squares, inner rosette, dot ring). Used in empty states in
 * accent at 40 %. Stroke follows currentColor.
 */
const C = 48;
const RING = Array.from({ length: 8 }, (_, index) => {
  const angle = ((index * 45 + 22.5) * Math.PI) / 180;
  return [C + Math.cos(angle) * 37, C + Math.sin(angle) * 37];
});
const PETALS = Array.from({ length: 8 }, (_, index) => index * 45);

/** @param {{ className?: string }} props */
export function AjrakhMark({ className }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M48 5 L91 48 L48 91 L5 48 Z" />
      <rect x="17.6" y="17.6" width="60.8" height="60.8" />
      <path d="M48 13 L83 48 L48 83 L13 48 Z" strokeOpacity="0.55" />
      <circle cx={C} cy={C} r="22" />
      <circle cx={C} cy={C} r="4" />
      {PETALS.map((rotation) => (
        <path key={rotation} d="M48 26 C52 32 52 38 48 44 C44 38 44 32 48 26 Z" transform={`rotate(${rotation} ${C} ${C})`} />
      ))}
      {RING.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
}
