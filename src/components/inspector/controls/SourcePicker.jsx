import { useMemo, useState } from 'react';
import { ChevronDown, Upload } from 'lucide-react';
import { motifsByCategory } from '@/assets/motifs';
import { Button, Popover, Tabs, Thumb } from '@/components/common';
import { MOTIF_CATEGORIES } from '@/constants';
import { cn } from '@/utils';
import { useRovingGrid } from '../hooks/useRovingGrid.js';
import { getSourceName, sameSource } from '../lib/sources.js';
import { SourceThumb } from './SourceThumb.jsx';

const COLUMNS = 4;

/** Tiles for one tab: library motifs of a category, uploads, or saved motifs. */
function useTiles(tab, assets, savedMotifs) {
  return useMemo(() => {
    if (tab === 'uploads') {
      return assets.map((a) => ({ key: a.id, name: a.name, source: { kind: 'asset', assetId: a.id }, colors: undefined }));
    }
    if (tab === 'saved') {
      return savedMotifs.map((s) => ({ key: s.id, name: s.name, source: s.source, colors: s.colors }));
    }
    return motifsByCategory(tab).map((m) => ({
      key: m.id,
      name: m.name,
      source: { kind: 'motif', motifId: m.id },
      colors: undefined,
    }));
  }, [tab, assets, savedMotifs]);
}

function TileGrid({ tiles, current, getAsset, onPick }) {
  const selectedIndex = Math.max(0, tiles.findIndex((t) => sameSource(t.source, current)));
  const { getCellProps } = useRovingGrid(tiles.length, COLUMNS, selectedIndex);
  return (
    <div data-roving-grid role="group" className="grid grid-cols-4 gap-1.5">
      {tiles.map((tile, index) => (
        <Thumb
          key={tile.key}
          label={tile.name}
          selected={sameSource(tile.source, current)}
          onClick={() => onPick(tile)}
          {...getCellProps(index)}
        >
          <SourceThumb source={tile.source} colors={tile.colors} getAsset={getAsset} className="size-full border-0 bg-transparent" />
        </Thumb>
      ))}
    </div>
  );
}

/**
 * Artwork chooser for a print layer, border layer or placed motif: a trigger
 * showing the current source, opening a popover grid of library motifs by
 * category plus the person's uploads and saved motifs.
 *
 * @param {object} props
 * @param {string} [props.label]
 * @param {object} props.source
 * @param {object} [props.colors]                  current slot overrides (thumbnail preview)
 * @param {(source: object, colors?: object) => void} props.onChange   colors only for saved motifs
 * @param {{ getMotif: Function, getAsset: Function }} props.lookups
 * @param {object[]} props.assets                  uploads (Asset[])
 * @param {object[]} [props.savedMotifs]           SavedMotif[]
 * @param {() => void} [props.onOpenUploads]       opens the library's Uploads tab
 */
export function SourcePicker({ label = 'Artwork', source, colors, onChange, lookups, assets, savedMotifs = [], onOpenUploads }) {
  const initialTab =
    source?.kind === 'asset' ? 'uploads' : (lookups.getMotif(source?.motifId)?.category ?? MOTIF_CATEGORIES[0].id);
  const [tab, setTab] = useState(initialTab);
  const [open, setOpen] = useState(false);
  const tiles = useTiles(tab, assets, savedMotifs);

  const tabs = [
    ...MOTIF_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
    { id: 'uploads', label: `Uploads${assets.length ? ` ${assets.length}` : ''}` },
    ...(savedMotifs.length ? [{ id: 'saved', label: 'Saved' }] : []),
  ];

  const pick = (tile) => {
    onChange(tile.source, tile.colors);
    setOpen(false);
  };

  return (
    <div className="grid gap-1.5">
      <span className="text-label text-ink-muted">{label}</span>
      <Popover
        open={open}
        onOpenChange={setOpen}
        side="left"
        align="start"
        label={`Choose ${label.toLowerCase()}`}
        trigger={
          <button
            type="button"
            aria-label={`${label}: ${getSourceName(source, lookups)}. Change`}
            className={cn(
              'flex min-h-11 w-full items-center gap-2.5 rounded-sm border border-line bg-sunken px-1.5 text-left',
              'transition-colors duration-150 hover:border-line-strong',
            )}
          >
            <SourceThumb source={source} colors={colors} getAsset={lookups.getAsset} className="size-8" />
            <span className="min-w-0 flex-1 truncate text-body text-ink">{getSourceName(source, lookups)}</span>
            <ChevronDown aria-hidden="true" className="mr-1 size-4 text-ink-subtle" />
          </button>
        }
      >
        <div className="grid w-[19rem] max-w-[calc(100vw-2rem)] gap-3 p-3">
          <Tabs value={tab} onValueChange={setTab} items={tabs} size="sm" label="Artwork categories" />
          <div className="max-h-72 overflow-y-auto scrollbar-thin pr-0.5">
            {tiles.length ? (
              <TileGrid key={tab} tiles={tiles} current={source} getAsset={lookups.getAsset} onPick={pick} />
            ) : (
              <div className="grid justify-items-start gap-2 py-4">
                <p className="text-body text-ink-muted">
                  {tab === 'uploads' ? 'No uploads yet. Add PNG, JPG or SVG artwork in the library.' : 'Nothing here yet.'}
                </p>
                {tab === 'uploads' && onOpenUploads ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={Upload}
                    onClick={() => {
                      setOpen(false);
                      onOpenUploads();
                    }}
                  >
                    Open uploads
                  </Button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </Popover>
    </div>
  );
}
