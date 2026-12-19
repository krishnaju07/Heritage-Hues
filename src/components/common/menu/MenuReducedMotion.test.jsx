import { MotionConfig } from 'framer-motion';
import { afterEach, describe, expect, it } from 'vitest';
import { OVERLAY_ATTRIBUTE } from '@/hooks';
import { cleanup, flush, press, render } from '../internal/testing.jsx';
import { ContextMenu } from './ContextMenu.jsx';
import { Menu } from './Menu.jsx';
import { MenuItem } from './MenuItem.jsx';

/*
 * Regression: under prefers-reduced-motion a keyboard-opened menu did not take
 * focus. The global reduced-motion rule gives every element a 0.01 ms
 * transition, so the panel's switch from `visibility: hidden` (before it is
 * measured) to visible landed a frame late, and focus() on a still-hidden item
 * is refused by the browser. jsdom has no transitions, so these tests pin the
 * invariant that prevents it: an overlay panel never uses `visibility` to hide.
 */

afterEach(cleanup);

/** Every inline style an overlay panel had while the callback ran (old values included). */
async function recordOverlayStyles(run) {
  const styles = [];
  const collect = (records) => {
    for (const record of records) {
      if (record.target instanceof Element && record.target.hasAttribute(OVERLAY_ATTRIBUTE)) styles.push(record.oldValue ?? '');
    }
  };
  const observer = new MutationObserver(collect);
  observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'], attributeOldValue: true });
  await run();
  collect(observer.takeRecords());
  observer.disconnect();
  document.querySelectorAll(`[${OVERLAY_ATTRIBUTE}]`).forEach((panel) => styles.push(panel.getAttribute('style') ?? ''));
  return styles;
}

const focusedText = () => document.activeElement?.textContent;

function Reduced({ children }) {
  return <MotionConfig reducedMotion="always">{children}</MotionConfig>;
}

describe('menus under reduced motion', () => {
  it('a keyboard-opened Menu focuses its first item and its panel is never visibility-hidden', async () => {
    const { container } = render(
      <Reduced>
        <Menu label="Zoom" trigger={<button type="button">46%</button>}>
          <MenuItem>Fit to screen</MenuItem>
          <MenuItem>Zoom to 100%</MenuItem>
        </Menu>
      </Reduced>,
    );
    const trigger = container.querySelector('button');
    trigger.focus();
    const styles = await recordOverlayStyles(async () => {
      press(trigger, 'ArrowDown');
      await flush();
    });
    expect(styles.length).toBeGreaterThan(0);
    for (const style of styles) expect(style).not.toMatch(/visibility:\s*hidden/);
    expect(focusedText()).toBe('Fit to screen');
  });

  it('Shift+F10 on a ContextMenu area focuses the first item and its panel is never visibility-hidden', async () => {
    const { container } = render(
      <Reduced>
        <ContextMenu label="Canvas" trigger={<div tabIndex={0}>canvas</div>}>
          <MenuItem>Select all motifs</MenuItem>
          <MenuItem>Paste</MenuItem>
        </ContextMenu>
      </Reduced>,
    );
    const area = container.querySelector('[tabindex="0"]');
    area.focus();
    const styles = await recordOverlayStyles(async () => {
      press(area, 'F10', { shiftKey: true });
      await flush();
    });
    for (const style of styles) expect(style).not.toMatch(/visibility:\s*hidden/);
    expect(focusedText()).toBe('Select all motifs');
  });
});
