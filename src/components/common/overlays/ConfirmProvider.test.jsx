import { Component, act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, click, flush, press, render } from '../internal/testing.jsx';
import { ConfirmProvider, normalizeConfirmOptions, useConfirm } from './ConfirmProvider.jsx';

afterEach(cleanup);

let confirmRef = null;
function Capture() {
  confirmRef = useConfirm();
  return null;
}

function setup() {
  render(
    <ConfirmProvider>
      <Capture />
    </ConfirmProvider>,
  );
  return confirmRef;
}

class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    return this.state.error ? <p data-error="">{this.state.error.message}</p> : this.props.children;
  }
}

const dialog = () => document.querySelector('[role=alertdialog]');
const button = (label) => [...document.querySelectorAll('button')].find((node) => node.textContent === label);

describe('useConfirm', () => {
  it('resolves true when confirmed', async () => {
    const confirm = setup();
    let promise;
    act(() => {
      promise = confirm({ title: 'Delete this look?', description: 'This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' });
    });
    await flush();
    expect(dialog().getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(dialog().getAttribute('aria-labelledby')).textContent).toBe('Delete this look?');
    expect(document.getElementById(dialog().getAttribute('aria-describedby')).textContent).toBe('This cannot be undone.');
    // Destructive questions focus Cancel first.
    expect(document.activeElement).toBe(button('Cancel'));
    click(button('Delete'));
    await expect(promise).resolves.toBe(true);
    await flush();
    expect(dialog()).toBeNull();
  });

  it('resolves false on Cancel and on Escape', async () => {
    const confirm = setup();
    let first;
    act(() => {
      first = confirm('Discard changes?');
    });
    await flush();
    expect(document.activeElement).toBe(button('Confirm'));
    click(button('Cancel'));
    await expect(first).resolves.toBe(false);
    await flush();
    let second;
    act(() => {
      second = confirm('Leave the studio?');
    });
    await flush();
    press(document.activeElement, 'Escape');
    await expect(second).resolves.toBe(false);
  });

  it('queues requests and settles them in order', async () => {
    const confirm = setup();
    let a;
    let b;
    act(() => {
      a = confirm('First question');
      b = confirm('Second question');
    });
    await flush();
    expect(dialog().textContent).toContain('First question');
    click(button('Confirm'));
    await expect(a).resolves.toBe(true);
    await flush();
    expect(dialog().textContent).toContain('Second question');
    click(button('Cancel'));
    await expect(b).resolves.toBe(false);
  });

  it('resolves pending requests false when the provider unmounts', async () => {
    const confirm = setup();
    let pending;
    act(() => {
      pending = confirm('Still there?');
    });
    cleanup();
    await expect(pending).resolves.toBe(false);
  });

  it('rejects requests without a title', async () => {
    const confirm = setup();
    await expect(confirm({ description: 'no title' })).rejects.toThrow(/title/);
    expect(() => normalizeConfirmOptions('')).toThrow();
    expect(normalizeConfirmOptions({ title: 'Delete?', tone: 'weird' }).tone).toBe('default');
  });

  it('throws a clear error outside the provider', () => {
    const silence = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(
      <Boundary>
        <Capture />
      </Boundary>,
    );
    expect(container.querySelector('[data-error]').textContent).toMatch(/ConfirmProvider/);
    silence.mockRestore();
  });
});
