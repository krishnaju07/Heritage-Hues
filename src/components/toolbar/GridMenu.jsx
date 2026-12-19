import { ChevronUp, Grid3x3 } from 'lucide-react';
import { IconButton, Menu, MenuCheckboxItem, MenuLabel, MenuSeparator } from '@/components/common';

/** Grid spacings offered in the menu, garment units. */
export const GRID_SIZES = Object.freeze([25, 50, 75, 100, 150]);

/**
 * Grid toggle with a small options menu (snap to grid, snap to guides, spacing).
 * @param {{ grid: { visible: boolean, snap: boolean, size: number }, snapGuides: boolean,
 *           onGrid: (patch: object) => void, onSnapGuides: (snap: boolean) => void }} props
 */
export function GridMenu({ grid, snapGuides, onGrid, onSnapGuides }) {
  return (
    <div className="flex items-center">
      <IconButton
        icon={Grid3x3}
        label={grid.visible ? 'Hide grid' : 'Show grid'}
        shortcut="g"
        active={grid.visible}
        onClick={() => onGrid({ visible: !grid.visible })}
      />
      <Menu
        label="Grid and snapping"
        side="top"
        align="end"
        offset={10}
        trigger={
          <button
            type="button"
            aria-label="Grid and snapping options"
            className="inline-flex h-9 w-5 items-center justify-center rounded-xs text-ink-subtle transition-colors duration-150 hover:bg-ink/6 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus active:bg-line aria-expanded:bg-sunken aria-expanded:text-ink pointer-coarse:h-11 pointer-coarse:w-9"
          >
            <ChevronUp aria-hidden="true" size={13} strokeWidth={2} />
          </button>
        }
      >
        <MenuCheckboxItem checked={grid.visible} onCheckedChange={(visible) => onGrid({ visible })} shortcut="g">
          Show grid
        </MenuCheckboxItem>
        <MenuCheckboxItem checked={grid.snap} onCheckedChange={(snap) => onGrid({ snap })}>
          Snap to grid
        </MenuCheckboxItem>
        <MenuCheckboxItem checked={snapGuides} onCheckedChange={onSnapGuides}>
          Snap to guides
        </MenuCheckboxItem>
        <MenuSeparator />
        <MenuLabel>Grid spacing</MenuLabel>
        {GRID_SIZES.map((size) => (
          <MenuCheckboxItem key={size} checked={grid.size === size} onCheckedChange={() => onGrid({ size })}>
            {size} units
          </MenuCheckboxItem>
        ))}
      </Menu>
    </div>
  );
}
