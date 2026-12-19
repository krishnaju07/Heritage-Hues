import { memo } from 'react';
import { Thumb } from '@/components/common';
import { usePrintPreview } from '../hooks/usePresetPreview.js';

/**
 * Print preset swatch rendered by the pattern engine, captioned with its
 * archive number (Playfair, like the lookbook's Print Archive) or name.
 * @param {{ preset: object, selected?: boolean, onApply: (preset: object) => void, tabIndex?: number }} props
 */
export const PresetTile = memo(function PresetTile({ preset, selected = false, onApply, ...cellProps }) {
  const url = usePrintPreview(preset.id, preset);
  return (
    <div className="grid min-w-0 gap-1">
      <Thumb
        label={`Apply ${preset.name}${preset.description ? `: ${preset.description}` : ''}`}
        src={url ?? undefined}
        showLabel="none"
        selected={selected}
        onClick={() => onApply(preset)}
        {...cellProps}
      >
        <span aria-hidden="true" className="block size-full animate-pulse" style={{ background: preset.color }} />
      </Thumb>
      <p className="truncate text-micro text-ink-muted" aria-hidden="true">
        {preset.archiveNumber ? <span className="type-serif mr-1 text-label text-accent-text">{preset.archiveNumber}</span> : null}
        {preset.archiveNumber ? preset.name.replace(/^Print Archive \d+\s*[·—-]?\s*/i, '') : preset.name}
      </p>
    </div>
  );
});
