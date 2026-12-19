/*
 * Switching themes swaps every colour token at once. Elements with colour
 * transitions (buttons, links, fields) would otherwise fade over 150–300 ms
 * while the rest of the page changes instantly, so the switch reads as a
 * staggered flash. Transitions are switched off for the one style recalc that
 * applies the new theme, then restored.
 */
const NO_TRANSITIONS = '*,*::before,*::after{transition:none!important}';

/** Adds a stylesheet that disables transitions; returns a function that removes it. */
function disableTransitions() {
  const canAdopt =
    typeof CSSStyleSheet === 'function' &&
    'replaceSync' in CSSStyleSheet.prototype &&
    Array.isArray(document.adoptedStyleSheets);
  if (canAdopt) {
    // Constructed sheets are created by script, so no inline <style> is needed.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(NO_TRANSITIONS);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((item) => item !== sheet);
    };
  }
  const style = document.createElement('style');
  style.textContent = NO_TRANSITIONS;
  document.head.appendChild(style);
  return () => style.remove();
}

/** Keep the browser UI colour (mobile address bar) in step with the page background token. */
function syncThemeColorMeta() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const color = window.getComputedStyle(document.documentElement).getPropertyValue('--color-app').trim();
  if (color) meta.setAttribute('content', color);
}

const nextFrame = (callback) =>
  typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame(callback) : window.setTimeout(callback, 0);

/**
 * Put `data-theme` on <html> (the tokens in src/styles/index.css switch on it)
 * without colour transitions, and update the theme-color meta.
 * @param {'light' | 'dark'} resolvedTheme
 */
export function applyDocumentTheme(resolvedTheme) {
  const root = document.documentElement;
  if (root.dataset.theme === resolvedTheme) {
    syncThemeColorMeta();
    return;
  }
  const restoreTransitions = disableTransitions();
  root.dataset.theme = resolvedTheme;
  // Reading a computed style flushes the recalc now, while transitions are off,
  // so no transition starts; the sheet can then go on the next frame.
  syncThemeColorMeta();
  window.getComputedStyle(document.body).getPropertyValue('color');
  nextFrame(restoreTransitions);
}
