import { useId } from 'react';
import { ArrowDownRight, ArrowUpLeft, NotebookPen } from 'lucide-react';
import { MenuItem, MenuSeparator } from '@/components/common';
import { DesignActionsMenu } from '@/features/projects/projects/DesignActionsMenu.jsx';
import { UserLookTile } from './UserLookTile.jsx';

/**
 * Looks of a visitor's collection as a grid. In collection order with no filter, looks can be
 * reordered by dragging, from the keyboard (handle) or with "Move earlier / later".
 *
 * @param {object} props
 * @param {Array<object>} props.looks              ProjectMeta[] in display order
 * @param {boolean} props.reorderable
 * @param {ReturnType<import('./useLookReorder.js').useLookReorder>} props.reorder
 * @param {ReturnType<import('@/features/projects/projects/useDesignActions.js').useDesignActions>} props.actions
 * @param {(meta: object) => void} props.onRename
 * @param {(meta: object) => void} props.onEditDetails
 */
export function UserLookGrid({ looks, reorderable, reorder, actions, onRename, onEditDetails }) {
  const helpId = useId();
  const byId = new Map(looks.map((l) => [l.id, l]));
  const ordered = reorderable ? reorder.order.map((id) => byId.get(id)).filter(Boolean) : looks;

  return (
    <>
      {reorderable ? (
        <p id={helpId} className="sr-only">
          Press Space to pick up a look, the arrow keys to move it, Space again to drop it, or
          Escape to cancel.
        </p>
      ) : null}
      <ul
        className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        aria-label="Looks"
      >
        {ordered.map((meta, index) => (
          <li
            key={meta.id}
            className="min-w-0"
            {...(reorderable ? reorder.dragProps(meta.id) : {})}
          >
            <UserLookTile
              meta={meta}
              number={index + 1}
              dragging={reorder.dragId === meta.id}
              handle={
                reorderable
                  ? {
                      describedBy: helpId,
                      lifted: reorder.liftedId === meta.id,
                      onKeyDown: (event) => reorder.onHandleKeyDown(event, meta.id),
                    }
                  : null
              }
              menu={
                <DesignActionsMenu meta={meta} actions={actions} onRename={() => onRename(meta)}>
                  <MenuItem icon={NotebookPen} onSelect={() => onEditDetails(meta)}>
                    Edit look details…
                  </MenuItem>
                  {reorderable ? (
                    <>
                      <MenuSeparator />
                      <MenuItem
                        icon={ArrowUpLeft}
                        disabled={index === 0}
                        onSelect={() => reorder.moveBy(meta.id, -1)}
                      >
                        Move earlier
                      </MenuItem>
                      <MenuItem
                        icon={ArrowDownRight}
                        disabled={index === ordered.length - 1}
                        onSelect={() => reorder.moveBy(meta.id, 1)}
                      >
                        Move later
                      </MenuItem>
                    </>
                  ) : null}
                </DesignActionsMenu>
              }
            />
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="assertive" aria-atomic="true">
        {reorder.announcement}
      </p>
    </>
  );
}
