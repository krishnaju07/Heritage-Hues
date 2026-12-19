import { fitInBox } from '../lib/sizes.js';
import { formatAspect } from '../lib/keepsakeRequests.js';

const BOX = 40;

/**
 * True-proportion outline of a keepsake format (a 2 × 6 in bookmark is drawn three times
 * taller than wide), with the one detail that identifies it: the bookmark's tassel hole,
 * a phone's rounded corners.
 * @param {{ format: object, checked?: boolean }} props
 */
export function FormatOutline({ format, checked = false }) {
  const aspect = formatAspect(format);
  const { width, height } = fitInBox(aspect * 100, 100, BOX - 4);
  const x = (BOX - width) / 2;
  const y = (BOX - height) / 2;
  const isPhone = format.kind === 'digital' && aspect < 0.6;
  const radius = isPhone ? Math.min(width, height) * 0.18 : 1.5;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${BOX} ${BOX}`}
      width={BOX}
      height={BOX}
      className={checked ? 'text-primary-text' : 'text-ink-subtle transition-colors duration-150 group-hover:text-ink-muted'}
    >
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={radius}
        fill="currentColor"
        fillOpacity={checked ? 0.12 : 0.06}
        stroke="currentColor"
        strokeWidth="1.25"
      />
      {format.features?.tasselHole && <circle cx={BOX / 2} cy={y + Math.max(3, height * 0.07)} r="1.4" fill="none" stroke="currentColor" strokeWidth="1" />}
      {isPhone && <rect x={BOX / 2 - width * 0.16} y={y + 2} width={width * 0.32} height="1.6" rx="0.8" fill="currentColor" />}
    </svg>
  );
}
