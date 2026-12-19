/*
 * Snapshot history for the project store (ARCHITECTURE §11). Pure state
 * transitions: projects are immutable with structural sharing, so a snapshot
 * is just a reference. Consecutive changes with the same mergeKey within
 * MERGE_WINDOW_MS, or inside a gesture, collapse into one undo step. The
 * merge chain survives gesture boundaries, so a burst of separate arrow-key
 * presses on one control (each its own short gesture) is one step too.
 */
import { CAPS } from '@/constants';
import { isDeepEqual } from '@/model';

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
  const key = typeof mergeKey === 'string' ? mergeKey : null;
  const continues = key !== null && key === lastMergeKey && now - lastMergeAt <= MERGE_WINDOW_MS;
  if (gesture.depth > 0) {
    // The gesture's first change may continue the previous chain; later ones fold into the
    // gesture's step. The chain outlives the gesture only while every change used one key.
    const first = !gesture.recorded;
    return {
      project: next,
      past: first && !continues ? pushCapped(past, project) : past,
      future: EMPTY,
      gesture: first ? { ...gesture, recorded: true } : gesture,
      lastMergeKey: first || key === lastMergeKey ? key : null,
      lastMergeAt: now,
    };
  }
  return {
    project: next,
    past: continues ? past : pushCapped(past, project),
    future: EMPTY,
    lastMergeKey: key,
    lastMergeAt: now,
  };
}

const unchanged = (project) => project;

/**
 * Take snapshots from the end of `stack` (`fromEnd`) or its start until one,
 * after `restore`, differs from `current`. A snapshot that `restore` changed
 * into a copy of the current design (it only differed by uploads deleted since)
 * would make the step look like it did nothing, so it is skipped.
 * @returns {{ project: object, rest: object[] }}
 */
function takeSnapshot(stack, current, restore, fromEnd) {
  let rest = stack;
  let project;
  do {
    const snapshot = fromEnd ? rest[rest.length - 1] : rest[0];
    rest = fromEnd ? rest.slice(0, -1) : rest.slice(1);
    project = restore(snapshot);
    if (project === snapshot || !isDeepEqual(project, current)) break;
  } while (rest.length > 0);
  return { project, rest };
}

/**
 * State after undo, or null when there is nothing to undo. Ends any open gesture.
 * `restore(snapshot) → project` re-validates the snapshot against the present
 * (the project store drops uses of uploads deleted since it was taken).
 */
export function undoState(state, { restore = unchanged } = {}) {
  if (!state.project || state.past.length === 0) return null;
  const { project, rest } = takeSnapshot(state.past, state.project, restore, true);
  return {
    project,
    past: rest,
    future: [state.project, ...state.future].slice(0, CAPS.historyDepth),
    lastMergeKey: null,
    gesture: NO_GESTURE,
  };
}

/** State after redo, or null when there is nothing to redo (`restore` as for undoState). */
export function redoState(state, { restore = unchanged } = {}) {
  if (!state.project || state.future.length === 0) return null;
  const { project, rest } = takeSnapshot(state.future, state.project, restore, false);
  return {
    project,
    past: pushCapped(state.past, state.project),
    future: rest,
    lastMergeKey: null,
    gesture: NO_GESTURE,
  };
}

/** Open a gesture (nestable): every change until the matching end is one undo step. */
export function beginGestureState(gesture) {
  return { depth: gesture.depth + 1, recorded: gesture.depth > 0 ? gesture.recorded : false };
}

/** Close a gesture level (the merge chain is kept; see recordChange). */
export function endGestureState(gesture) {
  const depth = Math.max(0, gesture.depth - 1);
  return depth === 0 ? NO_GESTURE : { ...gesture, depth };
}
