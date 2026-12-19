import { useMemo, useState } from 'react';
import { Eraser } from 'lucide-react';
import { BORDER_PRESETS } from '@/assets/borders';
import { motifsByCategory, MOTIFS } from '@/assets/motifs';
import { PALETTES } from '@/assets/palettes.js';
import { Button, SegmentedControl } from '@/components/common';
import { activeStoryId } from '@/components/inspector/lib/colorStory.js';
import { MOTIF_CATEGORIES } from '@/constants';
import { useEditorStore, useProjectStore } from '@/stores';
import { cn } from '@/utils';
import { BorderPresetTile } from '../BordersView.jsx';
import { MotifTile } from '../MotifTile.jsx';
import { PrintPresetTile } from '../PrintsView.jsx';

const CHIPS = [{ id: 'all', label: 'All' }, ...MOTIF_CATEGORIES];
const BORDER_FAMILIES = [
  { id: 'ajrakh', label: 'Ajrakh geometry' },
  { id: 'kalamkari', label: 'Kalamkari botanicals' },
  { id: 'classic', label: 'Classic finishes' },
];
/** Motif tiles in frame mode always place the motif on the frame (no "fill the selection"). */
const FRAME_TARGETS = Object.freeze({ selectionType: 'none', regionLabel: null, borderLabel: null });

function SectionTitle({ id, children }) {
  return (
    <h3 id={id} className="type-eyebrow px-1 pb-2 text-ink-subtle">
      {children}
    </h3>
  );
}

/** Filter chips: one tab for every motif family. */
function Chips({ value, onChange }) {
  return (
    <div role="group" aria-label="Motif families" className="flex flex-wrap gap-1.5 px-3 pb-3">
      {CHIPS.map((chip) => {
        const pressed = value === chip.id;
        return (
          <button
            key={chip.id}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(chip.id)}
            className={cn(
              'h-8 rounded-full border px-3 text-label transition-colors duration-150 ease-out-quint pointer-coarse:h-11',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
              pressed
                ? 'border-primary bg-primary-soft text-primary-text'
                : 'border-line text-ink-muted hover:border-line-strong hover:text-ink active:bg-sunken',
            )}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Motifs: every family as filter chips over one grid. Pressing a tile places
 * the motif in the middle of the frame; tiles also drag onto it.
 */
export function MotifsBlock({ actions, onUsed }) {
  const [category, setCategory] = useState('all');
  const motifs = useMemo(() => (category === 'all' ? MOTIFS : motifsByCategory(category)), [category]);
  const frameActions = useMemo(() => ({ ...actions, applySource: actions.addToGarment }), [actions]);
  return (
    <div>
      <Chips value={category} onChange={setCategory} />
      {motifs.length === 0 ? (
        <p className="px-4 py-6 text-body text-ink-muted">No motifs in this family yet.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-1.5 px-3 pb-4 @sm:grid-cols-4" aria-label="Motifs">
          {motifs.map((motif) => (
            <li key={motif.id}>
              <MotifTile motif={motif} colors={null} actions={frameActions} targets={FRAME_TARGETS} onUsed={onUsed} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Colour stories: every palette, Nilaya earth first. Pressing one recolours the whole frame. */
export function ColoursBlock({ blockActions, onUsed }) {
  const palette = useProjectStore((s) => s.project?.palette);
  const activeId = activeStoryId(palette, PALETTES);
  return (
    <ul className="grid gap-1 px-3 pb-4" aria-label="Colour stories">
      {PALETTES.map((story) => {
        const active = story.id === activeId;
        return (
          <li key={story.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (blockActions.applyStory(story)) onUsed?.({ type: 'palette', id: story.id });
              }}
              className={cn(
                'grid w-full gap-2 rounded-md border px-3 py-2.5 text-left transition-colors duration-150 ease-out-quint',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
                active ? 'border-primary bg-primary-soft' : 'border-line hover:border-line-strong hover:bg-sunken active:bg-line',
              )}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-label font-medium text-ink">{story.name}</span>
                {story.source ? (
                  <span className="type-eyebrow shrink-0 text-accent-text">Look {story.source.replace('look-', '')}</span>
                ) : null}
              </span>
              <span aria-hidden="true" className="flex h-4 overflow-hidden rounded-xs">
                {story.colors.map((color) => (
                  <span key={color} className="flex-1" style={{ background: color }} />
                ))}
              </span>
              <span className="line-clamp-2 text-micro text-ink-muted">{story.description}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Where a print or border goes: a segmented choice when the frame has a window. */
function TargetChoice({ label, options, value, onChange }) {
  if (options.length < 2) return null;
  return (
    <div className="px-3 pb-3">
      <SegmentedControl
        label={label}
        value={value}
        options={options.map((o) => ({ value: o.id, label: o.label }))}
        onChange={onChange}
        fullWidth
      />
    </div>
  );
}

/** Follow the selection when it points at one of `options`, else the first option. */
function useTarget(options, selectionType) {
  const selected = useEditorStore((s) => (s.selection?.type === selectionType ? s.selection.id : null));
  const [chosen, setChosen] = useState(null);
  const ids = options.map((o) => o.id);
  const value = [chosen, selected, ids[0]].find((id) => id && ids.includes(id)) ?? null;
  return [value, setChosen];
}

/** Borders: presets by family for the edge (or window) border, plus remove. */
export function BordersBlock({ targets, blockActions, actions, onUsed }) {
  const [slotId, setSlotId] = useTarget(targets.borders, 'border');
  const style = useProjectStore((s) => (slotId ? s.project?.borders?.[slotId] : null));
  const visible = Boolean(style?.visible);
  const presetId = visible ? (style?.presetId ?? null) : null;
  const slotLabel = targets.borders.find((b) => b.id === slotId)?.label ?? 'Border';
  const groups = useMemo(
    () =>
      BORDER_FAMILIES.map((f) => ({ ...f, presets: BORDER_PRESETS.filter((p) => p.family === f.id) })).filter(
        (g) => g.presets.length > 0,
      ),
    [],
  );
  const tileActions = useMemo(
    () => ({
      ...actions,
      applyBorderPreset: (preset) => {
        const ok = blockActions.applyBorder(preset, slotId);
        if (ok) onUsed?.({ type: 'border', id: preset.id });
        return ok;
      },
    }),
    [actions, blockActions, slotId, onUsed],
  );
  if (!slotId) return <p className="px-4 py-6 text-body text-ink-muted">This frame has no border.</p>;

  return (
    <div>
      <TargetChoice label="Border to style" options={targets.borders} value={slotId} onChange={setSlotId} />
      <div className="flex items-center gap-2 px-3 pb-4">
        <p className="min-w-0 flex-1 text-label text-ink-muted">
          {visible ? `${slotLabel} is on.` : `${slotLabel} is off. Pick one to add it.`}
        </p>
        <Button
          variant="secondary"
          size="sm"
          icon={Eraser}
          disabled={!visible}
          onClick={() => blockActions.removeBorder(slotId)}
        >
          Remove border
        </Button>
      </div>
      <div className="space-y-5 px-3 pb-4">
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={`frame-border-${group.id}`}>
            <SectionTitle id={`frame-border-${group.id}`}>{group.label}</SectionTitle>
            <ul className="grid gap-1.5">
              {group.presets.map((preset) => (
                <li key={preset.id}>
                  <BorderPresetTile
                    preset={preset}
                    selected={preset.id === presetId}
                    actions={tileActions}
                    targetLabel={slotLabel}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Prints: the Print Archive first, then the other repeats, on the field or the window. */
export function PrintsBlock({ targets, blockActions, actions, presets, onUsed }) {
  const [regionId, setRegionId] = useTarget(targets.regions, 'region');
  const regionLabel = targets.regions.find((r) => r.id === regionId)?.label ?? 'Field';
  const tileActions = useMemo(
    () => ({
      ...actions,
      applyPrintPreset: (preset) => {
        const ok = blockActions.applyPrint(preset, regionId);
        if (ok) onUsed?.({ type: 'print', id: preset.id });
        return ok;
      },
    }),
    [actions, blockActions, regionId, onUsed],
  );
  const section = (id, title, list) =>
    list.length > 0 ? (
      <section aria-labelledby={`frame-prints-${id}`}>
        <SectionTitle id={`frame-prints-${id}`}>{title}</SectionTitle>
        <ul className="grid grid-cols-2 gap-2 @sm:grid-cols-3">
          {list.map((preset) => (
            <li key={preset.id}>
              <PrintPresetTile preset={preset} actions={tileActions} targetLabel={regionLabel} />
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div>
      <TargetChoice label="Print on" options={targets.regions} value={regionId} onChange={setRegionId} />
      <div className="space-y-5 px-3 pb-4">
        {section('archive', 'The Print Archive', presets.archive)}
        {section('more', 'More repeats', presets.others)}
      </div>
    </div>
  );
}
