import { useMemo } from 'react';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { PRINT_PRESETS } from '@/assets/prints';
import { LibraryTile } from './LibraryTile.jsx';
import { renderPrintThumb } from './thumbRenderers.js';
import { useLazyThumb } from './useLazyThumb.js';

const ARCHIVE = new Map(SAMPLE_COLLECTION.archive.map((a) => [a.printPresetId, a]));
const familyLabel = (family) =>
  family ? family.charAt(0).toUpperCase() + family.slice(1) : undefined;

function CoverImage({ src }) {
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/** A print preset: the archive photograph when it has one, else a rendered repeat. */
export function PrintPresetTile({ preset, actions, targetLabel }) {
  const archive = ARCHIVE.get(preset.id) ?? null;
  const archiveImage = archive?.image ?? null;
  const { ref, src } = useLazyThumb(archiveImage ? null : `print:${preset.id}`, () =>
    renderPrintThumb(preset, actions.resolvers),
  );
  const shown = archiveImage?.src ?? src;
  return (
    <LibraryTile
      name={archive?.name ?? preset.name}
      detail={
        preset.archiveNumber ? `Print Archive ${preset.archiveNumber}` : familyLabel(preset.family)
      }
      description={preset.description}
      src={shown}
      preview={shown ? <CoverImage src={shown} /> : undefined}
      thumbRef={ref}
      actionHint={
        targetLabel
          ? `Press to print it on the ${targetLabel.toLowerCase()}.`
          : 'Press to apply it.'
      }
      onActivate={() => actions.applyPrintPreset(preset)}
    />
  );
}

/**
 * Complete print repeats: the collection's Print Archive 01–10 first (shown
 * with their swatches from the lookbook), then the other presets.
 * @param {object} props
 * @param {ReturnType<typeof import('./useLibraryActions.js').useLibraryActions>} props.actions
 * @param {ReturnType<typeof import('./SourceMenuItems.jsx').useSourceTargets>} props.targets
 */
export function PrintsView({ actions, targets }) {
  const { archive, others } = useMemo(() => {
    const sorted = [...PRINT_PRESETS];
    return {
      archive: sorted
        .filter((p) => p.archiveNumber)
        .sort((a, b) => a.archiveNumber.localeCompare(b.archiveNumber)),
      others: sorted.filter((p) => !p.archiveNumber),
    };
  }, []);

  const section = (id, title, presets) =>
    presets.length > 0 ? (
      <section aria-labelledby={`prints-${id}`}>
        <h3 id={`prints-${id}`} className="type-eyebrow px-1 pb-2 text-ink-subtle">
          {title}
        </h3>
        <ul className="grid grid-cols-2 gap-2 @sm:grid-cols-3">
          {presets.map((preset) => (
            <li key={preset.id}>
              <PrintPresetTile
                preset={preset}
                actions={actions}
                targetLabel={targets.regionLabel}
              />
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div className="space-y-5 px-3 pb-4">
      {section('archive', 'The Print Archive', archive)}
      {section('more', 'More repeats', others)}
    </div>
  );
}
