/*
 * Minimal React test helpers for the UI kit's Vitest suites (jsdom).
 * Testing Library is not a dependency, so this renders with react-dom/client
 * inside act() and dispatches real DOM events. Test-only: never import it
 * from application code.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionGlobalConfig } from 'framer-motion';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Finish Framer Motion animations immediately so exits unmount on the next tick.
MotionGlobalConfig.skipAnimations = true;

const mounted = new Set();

/** Render into a fresh container attached to document.body. */
export function render(ui) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  const handle = {
    container,
    rerender(next) {
      act(() => root.render(next));
    },
    unmount() {
      if (!mounted.has(handle)) return;
      mounted.delete(handle);
      act(() => root.unmount());
      container.remove();
    },
  };
  mounted.add(handle);
  return handle;
}

/** Unmount everything rendered by the current test (call in afterEach). */
export function cleanup() {
  for (const handle of [...mounted]) handle.unmount();
  document.body.innerHTML = '';
}

/** Render a hook; `result.current` holds its latest return value. */
export function renderHook(useHook, { initialProps } = {}) {
  const result = { current: undefined };
  function Probe({ hookProps }) {
    result.current = useHook(hookProps);
    return null;
  }
  const handle = render(<Probe hookProps={initialProps} />);
  return {
    result,
    rerender: (hookProps) => handle.rerender(<Probe hookProps={hookProps} />),
    unmount: handle.unmount,
  };
}

/** Dispatch a keydown (and optionally keyup) on an element. */
export function press(target, key, init = {}) {
  let event;
  act(() => {
    event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
  });
  return event;
}

export function release(target, key, init = {}) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true, ...init }));
  });
}

/** Mouse click with detail 1 (a pointer click, unlike element.click()). */
export function click(target, init = {}) {
  act(() => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, ...init }));
  });
}

export function pointer(target, type, init = {}) {
  act(() => {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, pointerType: 'mouse', ...init }));
  });
}

/** Let pending effects, microtasks and a few animation frames run. */
export async function flush(ms = 0) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** Set an input's value the way React notices, then fire input/change. */
export function typeInto(input, value) {
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
