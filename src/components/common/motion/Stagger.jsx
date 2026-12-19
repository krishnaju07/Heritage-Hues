import { Children, isValidElement } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotionSafe } from './useReducedMotionSafe.js';

/**
 * Reveal children one after another (cards of a grid, list rows). Each
 * direct child is wrapped in a motion item (`itemAs`, default div), so give
 * grid/flex layout to the Stagger itself and item classes via `itemClassName`.
 *
 * @param {object} props
 * @param {keyof typeof motion} [props.as='div']
 * @param {keyof typeof motion} [props.itemAs='div']
 * @param {string} [props.itemClassName]
 * @param {number} [props.stagger=0.05]   seconds between items
 * @param {number} [props.delay=0]
 * @param {number} [props.y=10]
 * @param {boolean} [props.inView=false]  start when scrolled into view instead of on mount
 */
export function Stagger({ as = 'div', itemAs = 'div', itemClassName, stagger = 0.05, delay = 0, y = 10, inView = false, className, children, ...rest }) {
  const { reduced, transition, distance } = useReducedMotionSafe();
  const Container = motion[as] ?? motion.div;
  const Item = motion[itemAs] ?? motion.div;
  const container = {
    hidden: {},
    shown: { transition: { staggerChildren: reduced ? 0 : stagger, delayChildren: delay } },
  };
  const item = {
    hidden: { opacity: 0, y: distance(y) },
    shown: { opacity: 1, y: 0, transition: transition('slow') },
  };
  const trigger =
    inView && typeof IntersectionObserver !== 'undefined'
      ? { whileInView: 'shown', viewport: { once: true, amount: 0.15 } }
      : { animate: 'shown' };

  return (
    <Container initial="hidden" variants={container} className={className} {...trigger} {...rest}>
      {Children.toArray(children).map((child, index) => (
        <Item key={isValidElement(child) && child.key != null ? child.key : index} variants={item} className={itemClassName}>
          {child}
        </Item>
      ))}
    </Container>
  );
}
