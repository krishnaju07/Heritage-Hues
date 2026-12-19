import { afterEach, describe, expect, it } from 'vitest';
import { applyDocumentTheme } from './applyDocumentTheme.js';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/** CSS text of every stylesheet the document has, adopted or in <head>. */
function sheetText() {
  const adopted = (document.adoptedStyleSheets ?? []).flatMap((sheet) => Array.from(sheet.cssRules, (rule) => rule.cssText));
  const inline = Array.from(document.head.querySelectorAll('style'), (style) => style.textContent);
  return [...adopted, ...inline].join('\n');
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
  document.head.innerHTML = '';
});

describe('applyDocumentTheme', () => {
  it('switches data-theme with transitions held for that frame only', async () => {
    document.documentElement.dataset.theme = 'light';
    applyDocumentTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(sheetText()).toMatch(/transition:\s*none\s*!important/);
    await nextFrame();
    expect(sheetText()).not.toMatch(/transition/);
  });

  it('leaves transitions alone when the theme is already applied', () => {
    document.documentElement.dataset.theme = 'dark';
    applyDocumentTheme('dark');
    expect(sheetText()).toBe('');
  });

  it('keeps the theme-color meta in step', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#f7f3ec';
    document.head.appendChild(meta);
    document.documentElement.style.setProperty('--color-app', '#0a0a0a');
    applyDocumentTheme('dark');
    expect(meta.getAttribute('content')).toBe('#0a0a0a');
    document.documentElement.style.removeProperty('--color-app');
  });
});
