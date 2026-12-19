import { useId } from 'react';
import { ARTBOARD } from '@/constants';
import { cn } from '@/utils';

/**
 * A keepsake frame drawn as a hairline outline at its true proportions: the frame's bounds on
 * the 1200 × 1500 artboard, with its inner window, punched holes and hint lines. A print swatch
 * fills it: always when the visitor arrived with a print, else on hover and focus as a hint.
 * Decorative: the link around it carries the name.
 *
 * @param {object} props
 * @param {import('../lib/frameChoices.js').FrameChoice} props.choice
 * @param {import('../lib/printSwatch.js').PrintSwatch|null} props.swatch
 * @param {boolean} props.filled  show the swatch at rest
 */
export function FrameOutline({ choice, swatch, filled }) {
  const clipId = `frame-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { bounds: b, outline } = choice;
  const line = { fill: 'none', stroke: 'currentColor', vectorEffect: 'non-scaling-stroke' };

  return (
    <svg
      viewBox={`0 0 ${ARTBOARD.width} ${ARTBOARD.height}`}
      className="block h-auto w-full overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={outline.silhouette} />
        </clipPath>
      </defs>
      {swatch ? (
        <g
          clipPath={`url(#${clipId})`}
          className={cn(
            'transition-opacity duration-200 ease-out-quint',
            filled ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
          )}
        >
          {swatch.image ? (
            <image
              href={swatch.image.src}
              x={b.x}
              y={b.y}
              width={b.width}
              height={b.height}
              preserveAspectRatio="xMidYMid slice"
            />
          ) : (
            <rect x={b.x} y={b.y} width={b.width} height={b.height} fill={swatch.color ?? 'none'} />
          )}
        </g>
      ) : null}
      <path d={outline.silhouette} {...line} strokeWidth={1.25} />
      {outline.panel ? <path d={outline.panel} {...line} strokeWidth={1} strokeOpacity={0.75} /> : null}
      {outline.lines.map((d) => (
        <path key={d} d={d} {...line} strokeWidth={1} strokeDasharray="3 3" strokeOpacity={0.75} />
      ))}
      {outline.holes.map((hole) => (
        <circle
          key={`${hole.x}-${hole.y}`}
          cx={hole.x}
          cy={hole.y}
          r={hole.r}
          className="fill-app"
          stroke="currentColor"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
