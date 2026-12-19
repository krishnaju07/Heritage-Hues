import { useEffect } from 'react';
import { SLIDE_MS, isAutoAdvancing } from '../lib/slideshowState.js';

/** Start fetching and decoding an image before its slide arrives. */
function preload(src) {
  if (typeof Image === 'undefined' || !src) return;
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
}

/**
 * Side effects of the slideshow state machine: the autoplay countdown (restarted for every
 * slide, so a manual move gives the new slide its full time), preloading the next image,
 * and holding the show while the tab is hidden.
 *
 * @param {object} options
 * @param {ReturnType<typeof import('../lib/slideshowState.js').createSlideshowState>} options.state
 * @param {(action: object) => void} options.dispatch
 * @param {import('../lib/slides.js').Slide[]} options.slides
 * @param {boolean} options.reduced  reduced motion asked for: autoplay stops (the visitor can restart it)
 */
export function useSlideshowEffects({ state, dispatch, slides, reduced }) {
  const running = isAutoAdvancing(state);
  const { index } = state;

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setTimeout(() => dispatch({ type: 'tick' }), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [running, index, dispatch]);

  useEffect(() => {
    if (slides.length > 1) preload(slides[(index + 1) % slides.length].image.src);
  }, [index, slides]);

  useEffect(() => {
    const sync = () => dispatch({ type: document.hidden ? 'hold' : 'release', reason: 'hidden' });
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [dispatch]);

  useEffect(() => {
    if (reduced) dispatch({ type: 'pause' });
  }, [reduced, dispatch]);
}
