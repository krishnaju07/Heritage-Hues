import { ChevronDown, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '@/components/common';
import { ZOOM_PRESETS, zoomPercent } from '@/components/canvas';

/**
 * Zoom percentage button that opens fit / preset levels.
 * @param {{ zoom: number, fitZoom: number, api: object, compact?: boolean }} props
 */
export function ZoomMenu({ zoom, fitZoom, api, compact = false }) {
  const percent = zoomPercent(zoom);
  return (
    <Menu
      label="Zoom"
      side="top"
      align="center"
      offset={10}
      trigger={
        <button
          type="button"
          aria-label={`Zoom ${percent} percent`}
          className="tabular inline-flex h-9 min-w-[4.25rem] items-center justify-center gap-1 rounded-sm px-2 text-label font-medium text-ink transition-colors duration-150 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:bg-line aria-expanded:bg-sunken pointer-coarse:h-11"
        >
          <span>{percent}%</span>
          {compact ? null : <ChevronDown aria-hidden="true" size={13} strokeWidth={2} className="text-ink-subtle" />}
        </button>
      }
    >
      <MenuItem icon={Maximize} shortcut="mod+0" onSelect={() => api.fitToScreen()} description={`${zoomPercent(fitZoom)}%`}>
        Fit to screen
      </MenuItem>
      <MenuSeparator />
      <MenuLabel>Zoom to</MenuLabel>
      {ZOOM_PRESETS.map((level) => (
        <MenuItem key={level} inset onSelect={() => api.zoomTo(level)}>
          {zoomPercent(level)}%
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuItem icon={ZoomIn} shortcut="mod+=" onSelect={() => api.zoomIn()}>
        Zoom in
      </MenuItem>
      <MenuItem icon={ZoomOut} shortcut="mod+-" onSelect={() => api.zoomOut()}>
        Zoom out
      </MenuItem>
    </Menu>
  );
}
