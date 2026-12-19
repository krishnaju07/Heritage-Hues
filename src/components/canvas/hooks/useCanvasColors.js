import { useEffect, useState } from 'react';

/*
 * Konva draws on a <canvas>, which cannot use Tailwind classes, so the
 * interaction layer reads the theme's colour roles from the CSS variables and
 * re-reads them whenever the theme attribute on <html> changes.
 */
const ROLES = Object.freeze({
  primary: '--color-primary',
  primaryText: '--color-primary-text',
  accent: '--color-accent',
  raised: '--color-raised',
  ink: '--color-ink',
  inkMuted: '--color-ink-muted',
  lineStrong: '--color-line-strong',
  surface: '--color-surface',
});

const FALLBACK = Object.freeze({
  primary: '#6b1e2e',
  primaryText: '#6b1e2e',
  accent: '#a8823f',
  raised: '#ffffff',
  ink: '#211c1a',
  inkMuted: '#5b524b',
  lineStrong: '#cbbfae',
  surface: '#fbf8f2',
});

/** '#rrggbb' + alpha → 'rgba(…)'; other colour strings pass through. */
export function withAlpha(color, alpha) {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function derive(base) {
  return {
    ...base,
    gridMinor: withAlpha(base.inkMuted, 0.16),
    gridMajor: withAlpha(base.inkMuted, 0.34),
    guide: base.primaryText,
    guideCenter: base.accent,
    marqueeFill: withAlpha(base.accent, 0.1),
  };
}

function readColors() {
  if (typeof document === 'undefined') return derive(FALLBACK);
  const style = getComputedStyle(document.documentElement);
  const out = {};
  for (const [key, variable] of Object.entries(ROLES)) {
    out[key] = style.getPropertyValue(variable).trim() || FALLBACK[key];
  }
  return derive(out);
}

/**
 * Theme colours for canvas drawing: the roles above plus gridMinor, gridMajor,
 * guide, guideCenter and marqueeFill.
 * @returns {Readonly<Record<string, string>>}
 */
export function useCanvasColors() {
  const [colors, setColors] = useState(readColors);
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setColors(readColors()));
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    return () => observer.disconnect();
  }, []);
  return colors;
}
