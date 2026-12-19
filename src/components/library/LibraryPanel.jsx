import { useEffect, useId, useRef } from 'react';
import { PanelFrame, PanelHeader } from '@/components/layout/studio';
import { useEditorStore } from '@/stores';
import { cn } from '@/utils';
import { BordersView } from './BordersView.jsx';
import { GarmentsView } from './GarmentsView.jsx';
import { LibrarySearchResults } from './LibrarySearchResults.jsx';
import { LibraryToolbar } from './LibraryToolbar.jsx';
import { getLibraryTab } from './libraryTabs.js';
import { MotifsView } from './MotifsView.jsx';
import { PrintsView } from './PrintsView.jsx';
import { RecentRow } from './RecentRow.jsx';
import { TexturesView } from './TexturesView.jsx';
import { UploadsView } from './UploadsView.jsx';
import { useLibraryPanelState } from './useLibraryPanelState.js';

function TabContent({ tab, context }) {
  const { actions, targets, previewColors, onUsed } = context;
  switch (tab.view) {
    case 'garments':
      return <GarmentsView actions={actions} />;
    case 'motifs':
      return (
        <MotifsView
          category={tab.category}
          previewColors={previewColors}
          actions={actions}
          targets={targets}
          onUsed={onUsed}
        />
      );
    case 'borders':
      return <BordersView actions={actions} targets={targets} />;
    case 'prints':
      return <PrintsView actions={actions} targets={targets} />;
    case 'textures':
      return <TexturesView actions={actions} />;
    case 'uploads':
      return <UploadsView actions={actions} targets={targets} onUsed={onUsed} />;
    default:
      return null;
  }
}

/**
 * The studio library (docs/ARCHITECTURE.md §15): garments, the five motif
 * families, borders, prints (with the Print Archive), fabrics and uploads,
 * with search across all of them and a recently-used row.
 *
 * Docked (desktop, tablet overlay) it is a panel whose sections are switched
 * from the LibraryRail; in a sheet (phones) it shows its own section strip.
 *
 * @param {object} props
 * @param {'docked'|'sheet'} [props.variant='docked']
 * @param {string} [props.id]             element id (the rail's aria-controls)
 * @param {() => void} [props.onCollapse] shows the collapse button (docked)
 * @param {(ref: { type: string, id: string }) => void} [props.onItemUsed] after a tile was used
 * @param {string} [props.className]
 */
export function LibraryPanel({ variant = 'docked', id, onCollapse, onItemUsed, className }) {
  const titleId = useId();
  const tabId = useEditorStore((s) => s.libraryTab);
  const setLibraryTab = useEditorStore((s) => s.setLibraryTab);
  const setLibrarySearch = useEditorStore((s) => s.setLibrarySearch);
  const state = useLibraryPanelState({ onItemUsed });
  const tab = getLibraryTab(tabId);
  const { searching } = state;
  const docked = variant === 'docked';
  const scrollRef = useRef(null);

  // A new section (or a new search) starts at the top, not where the last one was scrolled.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [tab.id, searching]);

  const body = (
    <>
      <LibraryToolbar
        query={state.query}
        searching={searching}
        onQueryChange={setLibrarySearch}
        kind={state.kind}
        onKindChange={state.setKind}
        counts={state.counts}
        showColorMode={
          (searching && state.counts.motif > 0) || (!searching && tab.view === 'motifs')
        }
        colorMode={state.colorMode}
        onColorModeChange={state.setColorMode}
        canPreviewPalette={state.canPreviewPalette}
        showTabs={!docked}
        tabId={tab.id}
        onTabChange={setLibraryTab}
      />
      {searching ? (
        <div className="pt-3">
          <LibrarySearchResults
            results={state.results}
            query={state.query.trim()}
            context={state.context}
            onClear={() => setLibrarySearch('')}
          />
        </div>
      ) : (
        <div className="pt-3">
          {tab.view !== 'garments' && tab.view !== 'uploads' ? (
            <RecentRow entries={state.recent} context={state.context} onClear={state.clearRecent} />
          ) : null}
          <p className="px-4 pb-3 text-label text-ink-muted">{tab.hint}</p>
          <div role="region" aria-label={tab.title}>
            <TabContent tab={tab} context={state.context} />
          </div>
        </div>
      )}
    </>
  );

  if (!docked) {
    return (
      <div
        id={id}
        data-coach="library"
        className={cn('@container flex min-h-0 flex-col', className)}
      >
        {body}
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
          eyebrow="Library"
          title={searching ? 'Search' : tab.title}
          titleId={titleId}
          side="left"
          onCollapse={onCollapse}
          collapseLabel="Hide library"
        />
      }
    >
      {body}
    </PanelFrame>
  );
}
