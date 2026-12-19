/*
 * Snapshot history for the project store (ARCHITECTURE §11). Pure state
 * transitions: projects are immutable with structural sharing, so a snapshot
 * is just a reference. Consecutive changes with the same mergeKey within
 * MERGE_WINDOW_MS, or inside a gesture, collapse into one undo step.
 */
import { CAPS } from '@/constants';

export const MERGE_WINDOW_MS = 800;
export const NO_GESTURE = Object.freeze({ depth: 0, recorded: false });
const EMPTY = Object.freeze([]);

/** Append to a stack, dropping the oldest entries beyond CAPS.historyDepth. */
export function pushCapped(stack, entry, cap = CAPS.historyDepth) {
  const kept = stack.length >= cap ? stack.slice(stack.length - cap + 1) : stack.slice();
  kept.push(entry);
  return kept;
}

/** History fields of a fresh document (load, create, replace, close). */
export function freshHistory() {
  return { past: EMPTY, future: EMPTY, lastMergeKey: null, lastMergeAt: 0, gesture: NO_GESTURE };
}

/**
 * State after `next` replaces the current project.
 * @param {{ project, past, gesture, lastMergeKey, lastMergeAt }} state
 * @param {object} next new project (a real change)
 * @param {{ mergeKey?: string|null, now: number }} options
 */
export function recordChange(state, next, { mergeKey = null, now }) {
  const { project, past, gesture, lastMergeKey, lastMergeAt } = state;
  if (gesture.depth > 0) {
    return {
      project: next,
      past: gesture.recorded ? past : pushCapped(past, project),
      future: EMPTY,
      gesture: gesture.recorded ? gesture : { ...gesture, recorded: true },
      lastMergeKey: null,
      lastMergeAt: now,
    };
  }
  const merges =
    typeof mergeKey === 'string' &&
    mergeKey === lastMergeKey &&
    now - lastMergeAt <= MERGE_WINDOW_MS;
  return {
    project: next,
    past: merges ? past : pushCapped(past, project),
    future: EMPTY,
    lastMergeKey: typeof mergeKey === 'string' ? mergeKey : null,
    lastMergeAt: now,
  };
}

/** State after undo, or null when there is nothing to undo. Ends any open gesture. */
export function undoState(state) {
  if (!state.project || state.past.length === 0) return null;
  return {
    project: state.past[state.past.length - 1],
    past: state.past.slice(0, -1),
    future: [state.project, ...state.future].slice(0, CAPS.historyDepth),
    lastMergeKey: null,
    gesture: NO_GESTURE,
  };
}

/** State after redo, or null when there is nothing to redo. */
export function redoState(state) {
  if (!state.project || state.future.length === 0) return null;
  return {
    project: state.future[0],
    past: pushCapped(state.past, state.project),
    future: state.future.slice(1),
    lastMergeKey: null,
    gesture: NO_GESTURE,
  };
}

/** Open a gesture (nestable): every change until the matching end is one undo step. */
export function beginGestureState(gesture) {
  return { depth: gesture.depth + 1, recorded: gesture.depth > 0 ? gesture.recorded : false };
}

/** Close a gesture level; at depth 0 the merge chain is cut. */
export function endGestureState(gesture) {
  const depth = Math.max(0, gesture.depth - 1);
  return depth === 0 ? NO_GESTURE : { ...gesture, depth };
}
