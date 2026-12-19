import { useId } from 'react';
import { clsx as cn } from 'clsx';
import { DOOR_MARK } from '@/assets/brand/doorMark.js';

/**
 * The Nilaya Creative mark: a charcoal door frame with the terracotta door swung open inside
 * it ("everyone is welcome"). Paths come from the brand sheet (`assets/brand/doorMark.js`), the
 * same geometry as the favicon and the door transitions. Colours are the theme's `brand-frame`
 * and `brand` tokens, so the frame turns ivory on the dark theme; `variant="mono"` draws both in
 * currentColor for single-colour uses. Legible from 16 px.
 *
 * @param {object} props
 * @param {number} [props.size=32]                  rendered height in CSS px
 * @param {'color'|'mono'} [props.variant='color']
 * @param {string} [props.title]                    accessible name; omit when a visible name sits beside it
 * @param {string} [props.className]
 */
export function BrandMark({ size = 32, variant = 'color', title, className }) {
  const titleId = useId();
  const mono = variant === 'mono';
  const width = Math.round((size * DOOR_MARK.width) / DOOR_MARK.height);

  return (
    <svg
      viewBox={DOOR_MARK.viewBox}
      width={width}
      height={size}
      className={cn('shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-labelledby={title ? titleId : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title id={titleId}>{title}</title> : null}
      <g className={mono ? 'fill-current' : 'fill-brand-frame'}>
        <path d={DOOR_MARK.frame} />
        <path d={DOOR_MARK.threshold} />
      </g>
      <path d={DOOR_MARK.door} className={mono ? 'fill-current' : 'fill-brand'} />
    </svg>
  );
}
