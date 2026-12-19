import { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import { getGarment } from '@/assets/garments';
import { PRINT_PRESETS } from '@/assets/prints';
import { CompositionPanel } from '@/components/inspector';
import { PanelFrame, PanelHeader } from '@/components/layout/studio';
import { useEditorStore, useProjectStore } from '@/stores';
import { cn } from '@/utils';
import { useLibraryActions } from '../useLibraryActions.js';
import { BordersBlock, ColoursBlock, MotifsBlock, PrintsBlock } from './FrameBlockViews.jsx';
import { FRAME_BLOCKS, frameBlockForTab } from './frameBlocks.js';
import { frameTargets, useFrameBlockActions } from './useFrameBlockActions.js';

/** Print Archive 01–10 first, then every other repeat. */
function usePrintGroups() {
  return useMemo(
    () => ({
      archive: PRINT_PRESETS.filter((p) => p.archiveNumber).sort((a, b) =>
        a.archiveNumber.localeCompare(b.archiveNumber),
      ),
      others: PRINT_PRESETS.filter((p) => !p.archiveNumber),
    }),
    [],
  );
}

/** Section strip for the phone sheet (the docked panel is switched from the rail). */
function BlockStrip({ activeId, onSelect }) {
  return (
    <div
      role="group"
      aria-label="Building blocks"
      className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-3 py-2 scrollbar-none"
    >
      {FRAME_BLOCKS.map(({ id, label, icon: Icon, storeTab }) => {
        const pressed = id === activeId;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={pressed}
            onClick={() => onSelect(storeTab)}
            className={cn(
              'flex h-11 shrink-0 items-center gap-1.5 rounded-md px-3 text-label transition-colors duration-150 ease-out-quint',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
              pressed ? 'bg-primary-soft text-primary-text' : 'text-ink-muted hover:bg-sunken hover:text-ink',
            )}
          >
            <Icon aria-hidden size={16} strokeWidth={1.75} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The frame studio's library (docs/EXPERIENCE.md §0, §3): the five creative
 * building blocks (Motifs, Colour stories, Borders, Prints, Composition), each
 * with the client's title and description. Docked beside the rail on desktop
 * and tablet; inside the bottom sheet on phones, with its own block strip.
 *
 * @param {object} props
 * @param {'docked'|'sheet'} [props.variant='docked']
 * @param {string} [props.id]
 * @param {() => void} [props.onCollapse]
 * @param {(ref: { type: string, id: string }) => void} [props.onItemUsed]  phones close the sheet
 * @param {string} [props.className]
 */
export function FrameLibraryPanel({ variant = 'docked', id, onCollapse, onItemUsed, className }) {
  const titleId = useId();
  const tab = useEditorStore((s) => s.libraryTab);
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab);
  const garmentId = useProjectStore((s) => s.project?.garmentId);
  const block = frameBlockForTab(tab);
  const actions = useLibraryActions();
  const blockActions = useFrameBlockActions();
  const targets = useMemo(() => frameTargets(getGarment(garmentId)), [garmentId]);
  const prints = usePrintGroups();
  const scrollRef = useRef(null);
  const docked = variant === 'docked';
  const onUsed = useCallback((ref) => onItemUsed?.(ref), [onItemUsed]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [block.id]);

  const shared = { actions, blockActions, targets, onUsed };
  const content = {
    motifs: <MotifsBlock {...shared} />,
    colours: <ColoursBlock {...shared} />,
    borders: <BordersBlock {...shared} />,
    prints: <PrintsBlock {...shared} presets={prints} />,
    composition: <CompositionPanel />,
  }[block.id];

  const body = (
    <div role="region" aria-labelledby={titleId} className="pb-2">
      {docked ? null : (
        <h2 id={titleId} className="type-serif px-4 pt-3 text-heading text-headline">
          {block.title}
        </h2>
      )}
      <p className="px-4 pt-1 pb-3 text-body text-ink-muted" data-block-description={block.id}>
        {block.description}
      </p>
      {content}
    </div>
  );

  if (!docked) {
    return (
      <div id={id} data-coach="library" className={cn('@container flex min-h-0 flex-col', className)}>
        <BlockStrip activeId={block.id} onSelect={setLibraryTab} />
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {body}
        </div>
      </div>
    );
  }

  return (
    <PanelFrame
      id={id}
      data-coach="library"
      side="left"
      labelledBy={titleId}
      bodyRef={scrollRef}
      className={cn('@container w-panel', className)}
      header={
        <PanelHeader
          eyebrow={`Building block ${FRAME_BLOCKS.indexOf(block) + 1} of ${FRAME_BLOCKS.length}`}
          title={block.title}
          titleId={titleId}
          side="left"
          onCollapse={onCollapse}
          collapseLabel="Hide building blocks"
        />
      }
    >
      {body}
    </PanelFrame>
  );
}
