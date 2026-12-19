import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/utils';
import { cleanup, click, render } from '../internal/testing.jsx';
import { ToastProvider, useToast } from './ToastProvider.jsx';

let api = null;
function Capture() {
  api = useToast();
  return null;
}

beforeEach(() => {
  vi.useFakeTimers();
  render(
    <ToastProvider>
      <Capture />
    </ToastProvider>,
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const items = () => [...document.querySelectorAll('section[aria-label=Notifications] li[data-state=open]')];
const advance = (ms) => act(() => vi.advanceTimersByTime(ms));
const settle = () => act(() => vi.runOnlyPendingTimers());

describe('ToastProvider', () => {
  it('shows a toast, announces it politely and dismisses it after its duration', () => {
    act(() => api.success('Saved to your projects'));
    expect(items()).toHaveLength(1);
    expect(items()[0].dataset.tone).toBe('success');
    expect(document.querySelector('[role=status][aria-live=polite]').textContent).toContain('Saved to your projects');
    advance(4100);
    settle();
    expect(items()).toHaveLength(0);
  });

  it('announces errors assertively with their safe message', () => {
    act(() => api.error(new AppError('upload/type', 'Only PNG, JPG or SVG files can be added.'), { title: 'Couldn’t add buta.gif' }));
    expect(document.querySelector('[role=alert]').textContent).toContain('Only PNG, JPG or SVG files can be added.');
    expect(items()[0].textContent).toContain('Couldn’t add buta.gif');
  });

  it('queues beyond three and shows waiting toasts as others leave', () => {
    act(() => {
      ['one', 'two', 'three', 'four'].forEach((title) => api.info(title));
    });
    expect(items().map((li) => li.querySelector('p').textContent)).toEqual(['one', 'two', 'three']);
    const firstDismiss = items()[0].querySelector('button[aria-label="Dismiss notification"]');
    click(firstDismiss);
    // The dismissed toast fades out (closing); the waiting one takes its place at once.
    expect(items().map((li) => li.querySelector('p').textContent)).toEqual(['two', 'three', 'four']);
  });

  it('pauses timers while hovered and resumes with the remaining time', () => {
    act(() => api.info('Archive 07 applied'));
    advance(3000);
    const list = document.querySelector('section[aria-label=Notifications] ol');
    act(() => list.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })));
    advance(10000);
    expect(items()).toHaveLength(1);
    act(() => list.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body })));
    advance(1900);
    expect(items()).toHaveLength(1);
    advance(200);
    settle();
    expect(items()).toHaveLength(0);
  });

  it('runs the action and dismisses', () => {
    const undo = vi.fn();
    act(() => api.info({ title: 'Look deleted', action: { label: 'Undo', onClick: undo } }));
    const action = [...items()[0].querySelectorAll('button')].find((node) => node.textContent === 'Undo');
    click(action);
    settle();
    expect(undo).toHaveBeenCalledTimes(1);
    expect(items()).toHaveLength(0);
  });

  it('updates a toast in place when shown again with the same id', () => {
    act(() => api.info({ id: 'autosave', title: 'Saving…' }));
    act(() => api.success({ id: 'autosave', title: 'Saved' }));
    expect(items()).toHaveLength(1);
    expect(items()[0].textContent).toContain('Saved');
  });
});
