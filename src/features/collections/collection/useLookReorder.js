import { useCallback, useState } from 'react';
import { useToast } from '@/components/common';
import { useCollectionStore } from '@/stores';
import { reportError } from '@/utils';
import { moveItem } from '../lib/looks.js';
import { reorderKeyStep, sameOrder } from '../lib/reorder.js';

/**
 * Reorder a collection's looks by drag and drop or from the keyboard (handle: Space to lift,
 * arrows to move, Space to drop, Escape to cancel), with spoken feedback. The new order shows
 * at once and is saved through useCollectionStore.reorderLooks; a failed save reverts it.
 *
 * @param {string} collectionId
 * @param {string[]} savedOrder   ids in the stored order
 * @param {(id: string) => string} nameOf
 */
export function useLookReorder(collectionId, savedOrder, nameOf) {
  const toast = useToast();
  const reorderLooks = useCollectionStore((s) => s.reorderLooks);
  const [local, setLocal] = useState(null); // { order, liftedId, origin } while reordering or saving
  const [dragId, setDragId] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const order = local?.order ?? savedOrder;

  const position = (ids, id) => `position ${ids.indexOf(id) + 1} of ${ids.length}`;

  const commit = useCallback(
    async (next) => {
      if (sameOrder(next, savedOrder)) {
        setLocal(null);
        return;
      }
      setLocal({ order: next, liftedId: null, origin: null });
      try {
        await reorderLooks(collectionId, next);
      } catch (error) {
        reportError(error, 'reorder looks');
        toast.error(error, { title: 'The new order was not saved' });
      } finally {
        setLocal(null);
      }
    },
    [collectionId, reorderLooks, savedOrder, toast],
  );

  const onHandleKeyDown = (event, id) => {
    const current = local ?? { order: savedOrder, liftedId: null, origin: null };
    const step = reorderKeyStep(current, id, event.key);
    if (!step.handled) return;
    event.preventDefault();
    const name = nameOf(id);
    if (step.effect === 'lift') {
      setLocal(step.state);
      setAnnouncement(
        `Picked up ${name}, ${position(step.state.order, id)}. Use the arrow keys to move, Space to drop, Escape to cancel.`,
      );
    } else if (step.effect === 'move') {
      setLocal(step.state);
      setAnnouncement(`${name}, ${position(step.state.order, id)}.`);
    } else if (step.effect === 'drop') {
      setAnnouncement(`${name} dropped at ${position(step.state.order, id)}.`);
      commit(step.state.order);
    } else if (step.effect === 'cancel') {
      setLocal(null);
      setAnnouncement(`Reorder cancelled. ${name} is back at ${position(savedOrder, id)}.`);
    }
  };

  const dragProps = (id) => ({
    draggable: true,
    onDragStart: (event) => {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', id);
      setDragId(id);
      setLocal({ order: savedOrder, liftedId: null, origin: savedOrder });
    },
    onDragOver: (event) => {
      if (!dragId) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      if (dragId === id) return;
      setLocal((s) => {
        const ids = s?.order ?? savedOrder;
        return {
          ...(s ?? { liftedId: null, origin: savedOrder }),
          order: moveItem(ids, ids.indexOf(dragId), ids.indexOf(id)),
        };
      });
    },
    onDrop: (event) => {
      if (!dragId) return;
      event.preventDefault();
      const next = local?.order ?? savedOrder;
      setDragId(null);
      setAnnouncement(`${nameOf(dragId)} moved to ${position(next, dragId)}.`);
      commit(next);
    },
    onDragEnd: () => {
      if (dragId) {
        setDragId(null);
        setLocal(null);
      }
    },
  });

  /** Menu commands for touch and pointer users: move one place earlier or later. */
  const moveBy = (id, delta) => {
    const from = order.indexOf(id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= order.length) return;
    const next = moveItem(order, from, to);
    setAnnouncement(`${nameOf(id)} moved to ${position(next, id)}.`);
    commit(next);
  };

  return {
    order,
    liftedId: local?.liftedId ?? null,
    dragId,
    announcement,
    onHandleKeyDown,
    dragProps,
    moveBy,
  };
}
