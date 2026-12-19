import { AnimatePresence, motion } from 'framer-motion';
import { ImageUp } from 'lucide-react';

/**
 * Shown while files are dragged over the studio: drop anywhere to add them to
 * your uploads. Purely visual (pointer-events none); the drop is handled by
 * the studio root.
 * @param {{ visible: boolean }} props
 */
export function FileDropOverlay({ visible }) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="file-drop"
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="pointer-events-none fixed inset-0 z-[65] grid place-items-center bg-scrim p-6"
        >
          <div className="rounded-xl border-2 border-dashed border-accent bg-raised px-10 py-8 text-center shadow-pop">
            <ImageUp aria-hidden size={32} strokeWidth={1.4} className="mx-auto text-accent-text" />
            <p className="type-serif mt-3 text-heading text-headline">Drop to add to your uploads</p>
            <p className="mt-1 text-body text-ink-muted">PNG, JPG, WebP or SVG artwork</p>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
