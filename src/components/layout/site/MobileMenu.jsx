import { useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu as MenuIcon, X } from 'lucide-react';
import { Button, IconButton, SegmentedControl } from '@/components/common';
import { useDismissableLayer, useFocusTrap, useScrollLock } from '@/hooks';
import { BRAND } from '@/config/brand.js';
import { SiteNavLinks } from './SiteNavLinks.jsx';
import { CREATE_PATH } from './siteNav.js';
import { useResolvedTheme } from './useResolvedTheme.js';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Device' },
];

/**
 * Phone and small-tablet navigation: a disclosure button that drops a full-width panel under
 * the header with the nav, the theme choice and the main call to action. Escape, an outside
 * press or a route change closes it; focus stays inside while it is open.
 *
 * @param {{ onStartDesigning?: () => void }} props
 */
export function MobileMenu({ onStartDesigning }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef(null);
  const { pathname } = useLocation();
  const { theme, setTheme } = useResolvedTheme();

  const close = () => setOpen(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

  // The trigger and the panel form one trap, so Tab can reach the close button.
  useScrollLock(open);
  useFocusTrap(rootRef, { enabled: open });
  useDismissableLayer({ enabled: open, refs: [rootRef], onEscape: close, onOutsidePress: close });

  return (
    <div ref={rootRef}>
      <IconButton
        icon={open ? X : MenuIcon}
        label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      />
      <AnimatePresence>
        {open ? (
          <motion.div
            key="panel"
            id={panelId}
            role="region"
            aria-label={`${BRAND.product} menu`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 top-topbar bottom-0 z-40 overflow-y-auto border-t border-line bg-app px-5 pb-10 pt-4 sm:px-8"
          >
            <nav aria-label="Main">
              <SiteNavLinks layout="stack" onNavigate={close} />
            </nav>
            <div className="mt-8 grid gap-3">
              <p className="type-eyebrow text-ink-subtle" aria-hidden="true">
                Theme
              </p>
              <SegmentedControl
                label="Theme"
                fullWidth
                size="md"
                options={THEME_OPTIONS}
                value={theme}
                onChange={setTheme}
              />
            </div>
            {onStartDesigning ? (
              <Button
                variant="primary"
                fullWidth
                className="mt-10"
                size="lg"
                iconRight={ArrowRight}
                onClick={() => {
                  close();
                  onStartDesigning();
                }}
              >
                Start creating
              </Button>
            ) : (
              <Button
                variant="primary"
                fullWidth
                className="mt-10"
                size="lg"
                iconRight={ArrowRight}
                to={CREATE_PATH}
                onClick={close}
              >
                Start creating
              </Button>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
