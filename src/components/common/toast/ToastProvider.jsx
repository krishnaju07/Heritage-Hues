import { createContext, useContext, useMemo, useReducer, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useEventListener, useHotkeys } from '@/hooks';
import { Z_LAYERS } from '../overlays/layers.js';
import { Portal } from '../overlays/Portal.jsx';
import { ToastItem } from './ToastItem.jsx';
import { TOAST_LIMIT, createToastState, getVisibleToasts, normalizeToast, toastReducer } from './toastQueue.js';

const ToastContext = createContext(null);

/**
 * @typedef {object} ToastApi
 * @property {(message: string | Error | object, options?: object) => string} success returns the toast id
 * @property {(message: string | Error | object, options?: object) => string} error   Errors show their safe user message
 * @property {(message: string | Error | object, options?: object) => string} info
 * @property {(toast: { tone?: 'success' | 'error' | 'info' } & object) => string} show
 * @property {(id: string) => void} dismiss
 * @property {() => void} clear
 */

/**
 * Hosts the toast stack (bottom-right; full width on phones). Timers pause
 * while the stack is hovered or focused and while the tab is hidden.
 * Messages are announced through persistent live regions (errors
 * assertively). F8 moves focus to the notifications.
 * @param {{ children: import('react').ReactNode, limit?: number }} props
 */
export function ToastProvider({ children, limit = TOAST_LIMIT }) {
  const [state, dispatch] = useReducer(toastReducer, undefined, createToastState);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const [announcement, setAnnouncement] = useState({ polite: '', assertive: '' });
  const countRef = useRef(0);
  const listRef = useRef(null);

  const api = useMemo(() => {
    const show = (tone, input, options) => {
      const toast = normalizeToast(tone, input, options);
      dispatch({ type: 'add', toast });
      // Alternate a zero-width space so repeating the same message is announced again.
      countRef.current += 1;
      const text = [toast.title, toast.description].filter(Boolean).join('. ') + (countRef.current % 2 ? '' : '\u200b');
      setAnnouncement((previous) => (toast.tone === 'error' ? { ...previous, assertive: text } : { ...previous, polite: text }));
      return toast.id;
    };
    return {
      show: (input) => show(input?.tone ?? 'info', input),
      success: (input, options) => show('success', input, options),
      error: (input, options) => show('error', input, options),
      info: (input, options) => show('info', input, options),
      dismiss: (id) => dispatch({ type: 'remove', id }),
      clear: () => dispatch({ type: 'clear' }),
    };
  }, []);

  useEventListener(typeof document !== 'undefined' ? document : null, 'visibilitychange', () => setHidden(document.hidden));
  useHotkeys({ f8: () => listRef.current?.querySelector('button')?.focus() }, { enabled: state.toasts.length > 0 });

  const visible = getVisibleToasts(state, limit);
  const paused = hovered || focused || hidden;

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Portal>
        <section
          aria-label="Notifications"
          className="pointer-events-none fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[22.5rem]"
          style={{ zIndex: Z_LAYERS.toast }}
        >
          <ol
            ref={listRef}
            className="pointer-events-auto flex flex-col gap-2"
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
            }}
          >
            <AnimatePresence initial={false}>
              {visible.map((toast) => (
                <ToastItem key={toast.id} toast={toast} paused={paused} onDismiss={api.dismiss} />
              ))}
            </AnimatePresence>
          </ol>
        </section>
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement.polite}
        </div>
        <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
          {announcement.assertive}
        </div>
      </Portal>
    </ToastContext.Provider>
  );
}

/**
 * Show notifications.
 * ```js
 * const toast = useToast();
 * toast.success('Saved to your projects');
 * toast.error(error, { title: 'Export failed' });
 * toast.info({ title: 'Look duplicated', action: { label: 'Undo', onClick: undo } });
 * ```
 * @returns {ToastApi}
 */
export function useToast() {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast() must be used inside <ToastProvider> (see src/app/providers.jsx).');
  return api;
}
