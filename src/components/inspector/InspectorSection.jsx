import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils';

// Open/closed state outlives the panel that renders it, so switching between
// two regions keeps the sections someone collapsed collapsed.
const sectionMemory = new Map();

/**
 * Collapsible inspector section: a small-caps eyebrow header (accent-text) over
 * a hairline rule, never a boxed card (docs/DESIGN_SYSTEM.md). The collapsed
 * summary is a value, so it reads in ink.
 * @param {object} props
 * @param {string} props.id                stable key for remembering open/closed
 * @param {string} props.title             eyebrow text
 * @param {import('react').ReactNode} [props.actions]   small controls on the header's right
 * @param {import('react').ReactNode} [props.summary]   one-line value shown while collapsed
 * @param {boolean} [props.defaultOpen]
 * @param {string} [props.className]
 * @param {import('react').ReactNode} props.children
 */
export function InspectorSection({ id, title, actions, summary, defaultOpen = true, className, children }) {
  const [open, setOpen] = useState(() => sectionMemory.get(id) ?? defaultOpen);
  const contentId = useId();

  const toggle = () => {
    setOpen((value) => {
      sectionMemory.set(id, !value);
      return !value;
    });
  };

  return (
    <section className={cn('border-t border-line first:border-t-0', className)} aria-labelledby={`${contentId}-h`}>
      <div className="flex min-h-11 items-center gap-1 pr-2 pl-2">
        <h3 className="min-w-0 flex-1" id={`${contentId}-h`}>
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls={contentId}
            className={cn(
              'group/section flex min-h-9 w-full items-center gap-1.5 rounded-xs pr-1 pl-2 text-left pointer-coarse:min-h-11',
              'transition-colors duration-150 hover:bg-sunken active:bg-sunken',
            )}
          >
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-3.5 shrink-0 text-ink-subtle transition-[color,transform] duration-200 ease-out-quint group-hover/section:text-ink',
                !open && '-rotate-90',
              )}
            />
            <span className="type-eyebrow shrink-0 text-accent-text">{title}</span>
            {!open && summary ? (
              <span className="tabular ml-auto min-w-0 truncate pl-2 text-label text-ink">{summary}</span>
            ) : null}
          </button>
        </h3>
        {actions ? <div className="flex shrink-0 items-center gap-0.5">{actions}</div> : null}
      </div>
      {open ? (
        <motion.div
          id={contentId}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 gap-3 px-4 pt-0.5 pb-4"
        >
          {children}
        </motion.div>
      ) : null}
    </section>
  );
}
