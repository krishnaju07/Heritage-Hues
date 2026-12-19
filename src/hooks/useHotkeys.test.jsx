import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, press, render } from '@/components/common/internal/testing.jsx';
import { useHotkeys } from './useHotkeys.js';

afterEach(cleanup);

function Shortcuts({ bindings, options }) {
  useHotkeys(bindings, options);
  return <input aria-label="name" />;
}

describe('useHotkeys', () => {
  it('runs the first matching binding and prevents the default', () => {
    const undo = vi.fn();
    const redo = vi.fn();
    render(<Shortcuts bindings={{ 'mod+z': undo, 'mod+shift+z, mod+y': redo }} />);
    const event = press(document.body, 'z', { ctrlKey: true });
    expect(undo).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    press(document.body, 'y', { ctrlKey: true });
    press(document.body, 'Z', { ctrlKey: true, shiftKey: true });
    expect(redo).toHaveBeenCalledTimes(2);
    expect(undo).toHaveBeenCalledTimes(1);
  });

  it('ignores typing targets unless allowed', () => {
    const remove = vi.fn();
    const save = vi.fn();
    const { container } = render(<Shortcuts bindings={{ delete: remove, 'mod+s': { handler: save, allowInInputs: true } }} />);
    const input = container.querySelector('input');
    press(input, 'Delete');
    expect(remove).not.toHaveBeenCalled();
    press(input, 's', { ctrlKey: true });
    expect(save).toHaveBeenCalledTimes(1);
    press(document.body, 'Delete');
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('skips events a focused control already handled', () => {
    const nudge = vi.fn();
    render(<Shortcuts bindings={{ arrowleft: nudge }} />);
    const event = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true });
    event.preventDefault();
    document.body.dispatchEvent(event);
    expect(nudge).not.toHaveBeenCalled();
  });

  it('respects enabled and repeat options', () => {
    const fit = vi.fn();
    const { rerender } = render(<Shortcuts bindings={[{ combo: 'mod+0', handler: fit, repeat: false }]} options={{ enabled: false }} />);
    press(document.body, '0', { ctrlKey: true });
    expect(fit).not.toHaveBeenCalled();
    rerender(<Shortcuts bindings={[{ combo: 'mod+0', handler: fit, repeat: false }]} options={{ enabled: true }} />);
    press(document.body, '0', { ctrlKey: true, repeat: true });
    expect(fit).not.toHaveBeenCalled();
    press(document.body, '0', { ctrlKey: true });
    expect(fit).toHaveBeenCalledTimes(1);
  });

  it('uses the latest handler without re-subscribing', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Shortcuts bindings={{ '?': first }} />);
    rerender(<Shortcuts bindings={{ '?': second }} />);
    press(document.body, '?', { shiftKey: true });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
