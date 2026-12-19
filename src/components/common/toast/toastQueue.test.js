import { describe, expect, it } from 'vitest';
import { AppError } from '@/utils';
import {
  TOAST_DURATIONS,
  TOAST_LIMIT,
  TOAST_QUEUE_CAP,
  addToast,
  createToastState,
  getVisibleToasts,
  normalizeToast,
  removeToast,
  toastReducer,
} from './toastQueue.js';

const make = (id, title = id) => normalizeToast('info', { id, title });

describe('normalizeToast', () => {
  it('accepts a message, defaults the duration by tone and creates an id', () => {
    const toast = normalizeToast('success', 'Saved to your projects');
    expect(toast).toMatchObject({ tone: 'success', title: 'Saved to your projects', duration: TOAST_DURATIONS.success, revision: 0 });
    expect(toast.id).toMatch(/^tst_/);
  });

  it('shows only the safe message of errors', () => {
    expect(normalizeToast('error', new AppError('upload/too-large', 'That file is over 10 MB.')).title).toBe('That file is over 10 MB.');
    expect(normalizeToast('error', new Error('TypeError: x is undefined')).title).toBe('Something went wrong. Please try again.');
    const titled = normalizeToast('error', new AppError('export/failed', 'The export could not finish.'), { title: 'Export failed' });
    expect(titled).toMatchObject({ title: 'Export failed', description: 'The export could not finish.' });
  });

  it('keeps valid actions, stays longer with one, and sanitises text', () => {
    const onClick = () => {};
    const toast = normalizeToast('info', { title: '  Archive 07\u0000 applied ', action: { label: 'Undo', onClick } });
    expect(toast.title).toBe('Archive 07 applied');
    expect(toast.action).toEqual({ label: 'Undo', onClick });
    expect(toast.duration).toBeGreaterThanOrEqual(7000);
    expect(normalizeToast('info', { title: 'x', action: { label: 'Bad' } }).action).toBeUndefined();
    expect(normalizeToast('info', { title: 'Pinned', duration: Infinity }).duration).toBe(Infinity);
  });

  it('refuses empty messages, except errors which get a generic line', () => {
    expect(() => normalizeToast('info', '')).toThrow();
    expect(normalizeToast('error', '').title).toBe('Something went wrong. Please try again.');
  });
});

describe('toast queue', () => {
  it('shows at most TOAST_LIMIT, first in first out', () => {
    let state = createToastState();
    for (const id of ['a', 'b', 'c', 'd', 'e']) state = addToast(state, make(id));
    expect(getVisibleToasts(state).map((t) => t.id)).toEqual(['a', 'b', 'c'].slice(0, TOAST_LIMIT));
    state = removeToast(state, 'a');
    expect(getVisibleToasts(state).map((t) => t.id)).toEqual(['b', 'c', 'd']);
  });

  it('updates a toast with the same id in place and bumps its revision', () => {
    let state = addToast(createToastState(), make('save', 'Saving…'));
    state = addToast(state, make('other'));
    state = addToast(state, make('save', 'Saved'));
    expect(state.toasts.map((t) => [t.id, t.title, t.revision])).toEqual([
      ['save', 'Saved', 1],
      ['other', 'other', 0],
    ]);
  });

  it('drops the oldest waiting toasts beyond the cap, never visible ones', () => {
    let state = createToastState();
    for (let i = 0; i < TOAST_QUEUE_CAP + 5; i += 1) state = addToast(state, make(`t${i}`));
    expect(state.toasts).toHaveLength(TOAST_QUEUE_CAP);
    expect(state.toasts.slice(0, TOAST_LIMIT).map((t) => t.id)).toEqual(['t0', 't1', 't2']);
    expect(state.toasts[state.toasts.length - 1].id).toBe(`t${TOAST_QUEUE_CAP + 4}`);
  });

  it('reduces add, remove and clear actions', () => {
    let state = toastReducer(createToastState(), { type: 'add', toast: make('a') });
    expect(toastReducer(state, { type: 'remove', id: 'missing' })).toBe(state);
    state = toastReducer(state, { type: 'clear' });
    expect(state.toasts).toEqual([]);
  });
});
