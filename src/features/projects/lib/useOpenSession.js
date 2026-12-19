import { useState } from 'react';

/**
 * A number that goes up each time `open` becomes true. Use it as the `key` of a dialog's form
 * so every opening starts fresh, while the old content stays put during the exit animation.
 * @param {boolean} open
 * @returns {number}
 */
export function useOpenSession(open) {
  const [session, setSession] = useState({ count: 0, wasOpen: false });
  if (open !== session.wasOpen) {
    const next = { count: session.count + (open ? 1 : 0), wasOpen: open };
    setSession(next);
    return next.count;
  }
  return session.count;
}
