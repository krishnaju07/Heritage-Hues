import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, pointer, press, render } from '@/components/common/internal/testing.jsx';
import { getLayerCount } from './layerStack.js';
import { useDismissableLayer } from './useDismissableLayer.js';
import { useFocusTrap } from './useFocusTrap.js';

afterEach(cleanup);

function Layer({ name, onEscape, onOutsidePress, enabled = true, children }) {
  const ref = useRef(null);
  useDismissableLayer({ enabled, refs: [ref], onEscape, onOutsidePress });
  return (
    <div ref={ref} data-layer={name}>
      {children}
    </div>
  );
}

describe('useDismissableLayer', () => {
  it('sends Escape to the top-most layer only', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    // Overlays open one after another (separate commits), like a listbox opened inside a dialog.
    const { rerender } = render(<Layer name="dialog" onEscape={outer} />);
    rerender(
      <Layer name="dialog" onEscape={outer}>
        <Layer name="listbox" onEscape={inner} />
      </Layer>,
    );
    expect(getLayerCount()).toBe(2);
    const event = press(document.body, 'Escape');
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
    rerender(<Layer name="dialog" onEscape={outer} />);
    press(document.body, 'Escape');
    expect(outer).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledTimes(1);
  });

  it('sends outside presses to the top layer, not for presses inside it', () => {
    const onOutsidePress = vi.fn();
    const { container } = render(
      <>
        <button type="button">elsewhere</button>
        <Layer name="menu" onOutsidePress={onOutsidePress}>
          <button type="button">item</button>
        </Layer>
      </>,
    );
    pointer(container.querySelector('[data-layer=menu] button'), 'pointerdown');
    expect(onOutsidePress).not.toHaveBeenCalled();
    pointer(container.querySelector('button'), 'pointerdown');
    expect(onOutsidePress).toHaveBeenCalledTimes(1);
  });

  it('lets components consume Escape first', () => {
    const onEscape = vi.fn();
    const { container } = render(
      <Layer name="popover" onEscape={onEscape}>
        <input onKeyDown={(event) => event.key === 'Escape' && event.preventDefault()} />
      </Layer>,
    );
    press(container.querySelector('input'), 'Escape');
    expect(onEscape).not.toHaveBeenCalled();
  });

  it('unregisters when disabled or unmounted', () => {
    const { rerender, unmount } = render(<Layer name="a" onEscape={() => {}} />);
    expect(getLayerCount()).toBe(1);
    rerender(<Layer name="a" enabled={false} onEscape={() => {}} />);
    expect(getLayerCount()).toBe(0);
    rerender(<Layer name="a" onEscape={() => {}} />);
    unmount();
    expect(getLayerCount()).toBe(0);
  });
});

function Trap({ enabled }) {
  const ref = useRef(null);
  useFocusTrap(ref, { enabled });
  return (
    <div ref={ref} tabIndex={-1} data-testid="trap">
      <button type="button">first</button>
      <button type="button">last</button>
    </div>
  );
}

describe('useFocusTrap', () => {
  it('moves focus in, cycles Tab and returns focus on disable', () => {
    const { container, rerender } = render(
      <>
        <button type="button" id="opener">
          open
        </button>
        <Trap enabled={false} />
      </>,
    );
    const opener = container.querySelector('#opener');
    opener.focus();
    rerender(
      <>
        <button type="button" id="opener">
          open
        </button>
        <Trap enabled />
      </>,
    );
    const [first, last] = container.querySelectorAll('[data-testid=trap] button');
    expect(document.activeElement).toBe(first);
    last.focus();
    const tab = press(last, 'Tab');
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    press(first, 'Tab', { shiftKey: true });
    expect(document.activeElement).toBe(last);
    rerender(
      <>
        <button type="button" id="opener">
          open
        </button>
        <Trap enabled={false} />
      </>,
    );
    expect(document.activeElement).toBe(opener);
  });
});
