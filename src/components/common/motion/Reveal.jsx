import { motion } from 'framer-motion';
import { useReducedMotionSafe } from './useReducedMotionSafe.js';

/**
 * Fade and rise into place when scrolled into view (once by default).
 * Transform and opacity only; reduced motion keeps a short fade.
 *
 * @param {object} props
 * @param {keyof typeof motion} [props.as='div']   any HTML tag Framer Motion supports
 * @param {number} [props.delay=0]                 seconds
 * @param {number} [props.y=14]                    rise distance in px
 * @param {boolean} [props.once=true]
 * @param {number} [props.amount=0.2]              share visible before revealing
 * @param {'fast' | 'base' | 'slow'} [props.speed='slow']
 */
export function Reveal({ as = 'div', delay = 0, y = 14, once = true, amount = 0.2, speed = 'slow', className, children, ...rest }) {
  const { transition, distance } = useReducedMotionSafe();
  const Component = motion[as] ?? motion.div;
  const canObserve = typeof IntersectionObserver !== 'undefined';
  const shown = { opacity: 1, y: 0 };
  return (
    <Component
      initial={{ opacity: 0, y: distance(y) }}
      {...(canObserve ? { whileInView: shown, viewport: { once, amount } } : { animate: shown })}
      transition={transition(speed, { delay })}
      className={className}
      {...rest}
    >
      {children}
    </Component>
  );
}
