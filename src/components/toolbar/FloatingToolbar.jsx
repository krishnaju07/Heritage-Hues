import { useRef } from 'react';
import {
  Columns2,
  Eye,
  Hand,
  MousePointer2,
  MoreHorizontal,
  ScanSearch,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { IconButton, Menu, MenuCheckboxItem, MenuItem, MenuSeparator } from '@/components/common';
import { useCanvasApi } from '@/components/canvas';
import { useElementSize } from '@/hooks';
import { cn } from '@/utils';
import { GridMenu } from './GridMenu.jsx';
import { ViewSwitch } from './ViewSwitch.jsx';
import { ZoomMenu } from './ZoomMenu.jsx';
import { useToolbarState } from './useToolbarState.js';
import { useToolbarKeyboard } from './useToolbarKeyboard.js';

/** Compare's shortcut key. */
const BACKSLASH = '\\';

/** Below this width the view toggles fold into a "More" menu. */
const COMPACT_WIDTH = 600;
/** Below this width zoom in / out live only in the zoom menu (pinch zooms on phones). */
const TINY_WIDTH = 440;

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line" />;
}

/**
 * Floating canvas toolbar, bottom centre of the canvas area: select / hand,
 * zoom out, zoom menu, zoom in, front / back, compare, loupe, grid (with
 * snapping options) and preview. Wired to the editor store and the canvas API.
 * On narrow canvases compare, loupe, grid and preview fold into "More".
 * Place it inside the (relatively positioned) canvas container.
 *
 * @param {{ className?: string, showViewSwitch?: boolean }} props  showViewSwitch false hides
 *   the front / back switch and its divider (single-sided designs: keepsake frames).
 */
export function FloatingToolbar({ className, showViewSwitch = true }) {
  const api = useCanvasApi();
  const { state, actions } = useToolbarState();
  const { ref: frameRef, width } = useElementSize();
  const barRef = useRef(null);
  const onKeyDown = useToolbarKeyboard(barRef);
  const compact = width > 0 && width < COMPACT_WIDTH;
  const tiny = width > 0 && width < TINY_WIDTH;
  const editing = state.mode === 'edit';

  return (
    <div ref={frameRef} className={cn('pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3 sm:pb-4', className)}>
      <div
        ref={barRef}
        role="toolbar"
        aria-label="Canvas tools"
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
        className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-line bg-raised/88 p-1 shadow-float backdrop-blur-md scrollbar-none"
      >
        {editing ? (
          <>
            <IconButton icon={MousePointer2} label="Select" shortcut="v" active={state.tool === 'select'} onClick={() => actions.setTool('select')} />
            <IconButton icon={Hand} label="Hand (pan)" shortcut="h" active={state.tool === 'hand'} onClick={() => actions.setTool('hand')} />
            <Divider />
          </>
        ) : null}
        {tiny ? null : <IconButton icon={ZoomOut} label="Zoom out" shortcut="mod+-" onClick={() => api.zoomOut()} />}
        <ZoomMenu zoom={state.zoom} fitZoom={state.fitZoom} api={api} compact={compact} />
        {tiny ? null : <IconButton icon={ZoomIn} label="Zoom in" shortcut="mod+=" onClick={() => api.zoomIn()} />}
        <Divider />
        {showViewSwitch ? (
          <>
            <ViewSwitch view={state.view} onChange={actions.setView} />
            <Divider />
          </>
        ) : null}
        {compact ? (
          <Menu
            label="More canvas tools"
            side="top"
            align="end"
            offset={10}
            trigger={<IconButton icon={MoreHorizontal} label="More tools" />}
          >
            {editing ? (
              <>
                <MenuCheckboxItem checked={state.compare.active} onCheckedChange={actions.setCompare} shortcut={BACKSLASH}>
                  Compare with the original
                </MenuCheckboxItem>
                <MenuCheckboxItem checked={state.loupe.active} onCheckedChange={actions.setLoupe} shortcut="l">
                  Detail loupe
                </MenuCheckboxItem>
                <MenuCheckboxItem checked={state.grid.visible} onCheckedChange={(visible) => actions.setGrid({ visible })} shortcut="g">
                  Show grid
                </MenuCheckboxItem>
                <MenuCheckboxItem checked={state.grid.snap} onCheckedChange={(snap) => actions.setGrid({ snap })}>
                  Snap to grid
                </MenuCheckboxItem>
                <MenuCheckboxItem checked={state.snapGuides} onCheckedChange={actions.setSnapGuides}>
                  Snap to guides
                </MenuCheckboxItem>
                <MenuSeparator />
              </>
            ) : null}
            <MenuItem icon={Eye} shortcut="p" onSelect={actions.togglePreview}>
              {editing ? 'Preview' : 'Exit preview'}
            </MenuItem>
          </Menu>
        ) : (
          <>
            {editing ? (
              <>
                <IconButton
                  icon={Columns2}
                  label="Compare with the original"
                  shortcut={BACKSLASH}
                  active={state.compare.active}
                  onClick={() => actions.setCompare(!state.compare.active)}
                />
                <IconButton icon={ScanSearch} label="Detail loupe" shortcut="l" active={state.loupe.active} onClick={() => actions.setLoupe(!state.loupe.active)} />
                <GridMenu grid={state.grid} snapGuides={state.snapGuides} onGrid={actions.setGrid} onSnapGuides={actions.setSnapGuides} />
                <Divider />
              </>
            ) : null}
            <IconButton icon={Eye} label={editing ? 'Preview' : 'Exit preview'} shortcut="p" active={!editing} onClick={actions.togglePreview} />
          </>
        )}
      </div>
    </div>
  );
}
