import { motion } from 'framer-motion';
import { cx } from '../internal/cx.js';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';

const SHAPES = {
  rect: 'rounded-md',
  text: 'h-3 rounded-xs',
  circle: 'rounded-full',
};

/**
 * Loading placeholder with a soft shimmer (transform only; static when
 * reduced motion is requested). Decorative unless it gets an `aria-label`
 * ("Rendering The Pink Cape"), which exposes it as a labelled image.
 *
 * @param {object} props
 * @param {'rect' | 'text' | 'circle'} [props.shape='rect']
 * @param {number} [props.lines=1]  text skeletons: several lines, the last one shorter
 * @param {string} [props.className] size it here (h-24, aspect-square, w-1/2 …)
 * @param {string} [props['aria-label']]
 */
export function Skeleton({ shape = 'rect', lines = 1, className, 'aria-label': ariaLabel, ...rest }) {
  const { reduced } = useReducedMotionSafe();
  const semantics = ariaLabel ? { role: 'img', 'aria-label': ariaLabel, 'aria-busy': true, 'aria-hidden': undefined } : { 'aria-hidden': true };
  if (shape === 'text' && lines > 1) {
    return (
      <div {...semantics} {...rest} className={cx('grid gap-2', className)}>
        {Array.from({ length: lines }, (_, index) => (
          <SkeletonBlock key={index} reduced={reduced} className={cx(SHAPES.text, index === lines - 1 ? 'w-3/5' : 'w-full')} />
        ))}
      </div>
    );
  }
  return <SkeletonBlock reduced={reduced} className={cx(SHAPES[shape] ?? SHAPES.rect, className)} {...semantics} {...rest} />;
}

// The ink tint (as for highlights) sits a step off any surface in both themes;
// bg-sunken is near-black in dark and made placeholders read as holes.
function SkeletonBlock({ reduced, className, ...rest }) {
  return (
    <div aria-hidden="true" {...rest} className={cx('relative isolate overflow-hidden bg-ink/6', className)}>
      {reduced ? null : (
        <motion.span
          className="absolute inset-0 bg-[linear-gradient(90deg,transparent,var(--color-raised),transparent)] opacity-70"
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 1.6, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.2 }}
        />
      )}
    </div>
  );
}
