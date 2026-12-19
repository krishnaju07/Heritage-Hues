/*
 * Pure toast queue. Toasts show first-in first-out, at most `limit` at once;
 * the rest wait and appear (with a fresh timer) as earlier ones leave.
 */
import { createId, getErrorMessage, sanitizeText } from '@/utils';

export const TOAST_LIMIT = 3;
/** Oldest waiting toasts are dropped beyond this many. */
export const TOAST_QUEUE_CAP = 20;
export const TOAST_DURATIONS = Object.freeze({ success: 4000, info: 5000, error: 8000 });
export const TOAST_TONES = Object.freeze(['success', 'error', 'info']);

/**
 * @typedef {object} ToastAction
 * @property {string} label
 * @property {() => void} onClick
 *
 * @typedef {object} Toast
 * @property {string} id
 * @property {'success' | 'error' | 'info'} tone
 * @property {string} title
 * @property {string} [description]
 * @property {ToastAction} [action]
 * @property {number} duration   ms; Infinity stays until dismissed
 * @property {number} revision   bumps when a toast with the same id is shown again (restarts its timer)
 */

/** @returns {{ toasts: Toast[] }} */
export function createToastState() {
  return { toasts: [] };
}

function messageOf(value) {
  if (value instanceof Error) return getErrorMessage(value);
  return typeof value === 'string' ? value : '';
}

/**
 * Normalise what callers pass to toast.success / error / info.
 * Accepts a message string, an Error (its safe user message, never internals)
 * or an options object { id, title, description, action, duration }.
 * `toast.error(error, { title: 'Export failed' })` puts the error's message
 * in the description.
 * @param {'success' | 'error' | 'info'} tone
 * @param {string | Error | object} input
 * @param {object} [options]
 * @returns {Toast}
 */
export function normalizeToast(tone, input, options = {}) {
  const safeTone = TOAST_TONES.includes(tone) ? tone : 'info';
  const isOptions = input !== null && typeof input === 'object' && !(input instanceof Error);
  let merged;
  if (isOptions) merged = { ...input, ...options };
  else if (options.title) merged = { ...options, description: options.description ?? messageOf(input) };
  else merged = { ...options, title: messageOf(input) };

  let title = sanitizeText(messageOf(merged.title), 140);
  if (!title && safeTone === 'error') title = getErrorMessage(null);
  if (!title) throw new Error('A toast needs a message.');

  const action =
    merged.action && typeof merged.action.onClick === 'function' && typeof merged.action.label === 'string'
      ? { label: sanitizeText(merged.action.label, 32), onClick: merged.action.onClick }
      : undefined;
  const requested = Number(merged.duration);
  // Toasts with an action stay a little longer so there is time to reach the button.
  const fallback = action ? Math.max(TOAST_DURATIONS[safeTone], 7000) : TOAST_DURATIONS[safeTone];
  const description = sanitizeText(messageOf(merged.description), 280);
  return {
    id: typeof merged.id === 'string' && merged.id ? merged.id : createId('tst'),
    tone: safeTone,
    title,
    description: description || undefined,
    action,
    duration: requested > 0 ? requested : fallback,
    revision: 0,
  };
}

/**
 * Add a toast, or update one with the same id in place (and restart its timer).
 * @param {{ toasts: Toast[] }} state
 * @param {Toast} toast
 */
export function addToast(state, toast) {
  const index = state.toasts.findIndex((item) => item.id === toast.id);
  if (index >= 0) {
    const toasts = state.toasts.slice();
    toasts[index] = { ...toast, revision: state.toasts[index].revision + 1 };
    return { toasts };
  }
  const toasts = [...state.toasts, toast];
  // Drop the oldest waiting toasts (never visible ones) when the queue overflows.
  while (toasts.length > TOAST_QUEUE_CAP) toasts.splice(TOAST_LIMIT, 1);
  return { toasts };
}

/** Remove a toast by id (no-op when it is gone). */
export function removeToast(state, id) {
  const toasts = state.toasts.filter((item) => item.id !== id);
  return toasts.length === state.toasts.length ? state : { toasts };
}

/** Toasts currently on screen. */
export function getVisibleToasts(state, limit = TOAST_LIMIT) {
  return state.toasts.slice(0, limit);
}

/** Reducer for useReducer. */
export function toastReducer(state, action) {
  switch (action.type) {
    case 'add':
      return addToast(state, action.toast);
    case 'remove':
      return removeToast(state, action.id);
    case 'clear':
      return createToastState();
    default:
      return state;
  }
}
