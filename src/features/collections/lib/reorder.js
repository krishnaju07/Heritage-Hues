import { moveItem } from './looks.js';

/**
 * Keyboard reorder as a pure state machine, so it can be unit-tested without a DOM.
 * State: { order: string[], liftedId: string|null, origin: string[]|null }.
 * Keys: Space/Enter lift or drop, arrows move the lifted item, Escape cancels.
 *
 * @param {{ order: string[], liftedId: string|null, origin: string[]|null }} state
 * @param {string} id     the item whose handle received the key
 * @param {string} key    KeyboardEvent.key
 * @returns {{ state: object, effect: null|'lift'|'move'|'drop'|'cancel', handled: boolean }}
 */
export function reorderKeyStep(state, id, key) {
  const lifted = state.liftedId === id;
  if (key === ' ' || key === 'Enter') {
    if (!lifted)
      return {
        state: { ...state, liftedId: id, origin: state.order },
        effect: 'lift',
        handled: true,
      };
    return { state: { ...state, liftedId: null, origin: null }, effect: 'drop', handled: true };
  }
  if (!lifted) return { state, effect: null, handled: false };
  if (key === 'Escape') {
    return {
      state: { order: state.origin ?? state.order, liftedId: null, origin: null },
      effect: 'cancel',
      handled: true,
    };
  }
  const delta = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[key];
  const homeEnd = { Home: -Infinity, End: Infinity }[key];
  if (delta === undefined && homeEnd === undefined) return { state, effect: null, handled: false };
  const from = state.order.indexOf(id);
  const to = homeEnd === undefined ? from + delta : homeEnd < 0 ? 0 : state.order.length - 1;
  if (to < 0 || to >= state.order.length || to === from)
    return { state, effect: null, handled: true };
  return {
    state: { ...state, order: moveItem(state.order, from, to) },
    effect: 'move',
    handled: true,
  };
}

/** True when two id lists hold the same ids in the same order. */
export function sameOrder(a, b) {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}
