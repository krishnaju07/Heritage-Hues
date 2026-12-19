import { Ellipsis } from 'lucide-react';
import { IconButton, Menu, MenuSeparator } from '@/components/common';
import { LibraryTile } from './LibraryTile.jsx';
import { SourceMenuItems, sourceActionHint } from './SourceMenuItems.jsx';

/**
 * Tile for anything that is a Source and not a built-in motif (uploads, saved
 * motifs): press to use, drag to place, and the same actions in a right-click
 * menu and behind a visible "more" button (touch screens have no right click).
 *
 * @param {object} props
 * @param {{ name: string }} props.item
 * @param {object} props.source
 * @param {object|null} props.colors
 * @param {string|null} props.src
 * @param {(node: Element|null) => void} [props.thumbRef]
 * @param {string} [props.detail]
 * @param {string} [props.description]  craft context, announced as the tile's description
 * @param {ReturnType<typeof import('./useLibraryActions.js').useLibraryActions>} props.actions
 * @param {ReturnType<typeof import('./SourceMenuItems.jsx').useSourceTargets>} props.targets
 * @param {() => void} props.onUsed
 * @param {import('react').ReactNode} [props.extraMenu]  more MenuItems (rename, delete)
 */
export function SourceTile({
  item,
  source,
  colors,
  src,
  thumbRef,
  detail,
  description,
  actions,
  targets,
  onUsed,
  extraMenu,
}) {
  const used = () => onUsed();
  return (
    <div className="group/tile relative">
      <LibraryTile
        name={item.name}
        detail={detail}
        description={description}
        src={src}
        thumbRef={thumbRef}
        dragSource={source}
        onDragStart={used}
        actionHint={sourceActionHint(targets)}
        onActivate={() => {
          if (actions.applySource(source, { colors, name: item.name })) used();
        }}
        menu={
          <>
            <SourceMenuItems
              source={source}
              colors={colors}
              name={item.name}
              actions={actions}
              targets={targets}
              onUsed={used}
            />
            {extraMenu ? <MenuSeparator /> : null}
            {extraMenu}
          </>
        }
      />
      <span className="absolute right-1.5 top-1.5 opacity-0 transition-opacity duration-150 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 pointer-coarse:opacity-100">
        <Menu
          label={`${item.name} actions`}
          align="end"
          trigger={
            <IconButton
              icon={Ellipsis}
              label={`More for ${item.name}`}
              size="sm"
              variant="secondary"
            />
          }
        >
          <SourceMenuItems
            source={source}
            colors={colors}
            name={item.name}
            actions={actions}
            targets={targets}
            onUsed={used}
          />
          {extraMenu ? <MenuSeparator /> : null}
          {extraMenu}
        </Menu>
      </span>
    </div>
  );
}
