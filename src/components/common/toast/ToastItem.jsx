import { useEffect, useRef } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { Button } from '../buttons/Button.jsx';
import { IconButton } from '../buttons/IconButton.jsx';
import { cx } from '../internal/cx.js';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';

const TONES = {
  success: { icon: CircleCheck, iconClass: 'text-success', bar: 'before:bg-success' },
  error: { icon: CircleAlert, iconClass: 'text-danger', bar: 'before:bg-danger' },
  info: { icon: Info, iconClass: 'text-accent-text', bar: 'before:bg-accent' },
};

/**
 * One toast card. Its timer pauses while `paused` and keeps the remaining
 * time; showing the same id again (new revision) restarts it.
 * @param {{ toast: import('./toastQueue.js').Toast, paused: boolean, onDismiss: (id: string) => void }} props
 */
export function ToastItem({ toast, paused, onDismiss }) {
  const { id, tone, title, description, action, duration, revision } = toast;
  const remainingRef = useRef(duration);
  const isPresent = useIsPresent();
  const { reduced, transition, distance } = useReducedMotionSafe();
  const look = TONES[tone] ?? TONES.info;
  const Icon = look.icon;

  useEffect(() => {
    remainingRef.current = duration;
  }, [duration, revision]);

  useEffect(() => {
    if (paused || !Number.isFinite(remainingRef.current)) return undefined;
    const startedAt = Date.now();
    const timer = setTimeout(() => onDismiss(id), Math.max(0, remainingRef.current));
    return () => {
      clearTimeout(timer);
      remainingRef.current -= Date.now() - startedAt;
    };
  }, [paused, revision, id, onDismiss]);

  return (
    <motion.li
      layout={!reduced}
      initial={{ opacity: 0, y: distance(14), scale: reduced ? 1 : 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.96, transition: transition('fast') }}
      transition={transition('base')}
      data-tone={tone}
      // A toast fading out can no longer be focused or pressed.
      data-state={isPresent ? 'open' : 'closing'}
      inert={!isPresent || undefined}
      className={cx(
        'pointer-events-auto relative flex gap-3 overflow-hidden rounded-md border border-line bg-raised py-3 pl-4 pr-2 shadow-float',
        "before:absolute before:inset-y-0 before:left-0 before:w-0.75 before:content-['']",
        look.bar,
      )}
    >
      <Icon aria-hidden="true" size={18} strokeWidth={1.75} className={cx('mt-px shrink-0', look.iconClass)} />
      <div className="min-w-0 flex-1">
        <p className="text-body font-medium text-ink">{title}</p>
        {description ? <p className="mt-0.5 text-label text-ink-muted">{description}</p> : null}
        {action ? (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 mt-1 text-primary-text hover:text-primary-text"
            onClick={() => {
              action.onClick();
              onDismiss(id);
            }}
          >
            {action.label}
          </Button>
        ) : null}
      </div>
      <IconButton icon={X} label="Dismiss notification" size="sm" tooltip={false} className="-my-1 shrink-0" onClick={() => onDismiss(id)} />
    </motion.li>
  );
}
