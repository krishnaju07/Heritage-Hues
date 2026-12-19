import { useCallback, useMemo } from 'react';
import { Library } from 'lucide-react';
import { Button, EmptyState } from '@/components/common';
import { getViewMotifs } from '@/model';
import { InspectorSection } from '../InspectorSection.jsx';
import { ReorderableList } from '../controls/ReorderableList.jsx';
import { reorderByDrop } from '../lib/layerOrder.js';
import { wearerSideHint } from '../lib/wearerSide.js';
import { getSourceName } from '../lib/sources.js';
import { MotifLayerRow } from './MotifLayerRow.jsx';
import { PieceRow } from './PieceRow.jsx';

/** Unique ids in first-seen order (a view may list one border slot several times). */
const uniqueIds = (entries) => [...new Set((entries ?? []).map((e) => e.id))];

/**
 * Layers tab: every placed motif of the current view (top of the list = top
 * of the stack) with rename, visibility, lock and drag / keyboard reordering,
 * then the view's garment pieces and borders with visibility and selection.
 * @param {{ ctx: object, actions: object }} props
 */
export function LayersPanel({ ctx, actions }) {
  const { project, garment, view, selection } = ctx;
  const motifs = getViewMotifs(project, view);
  const selectedIds = useMemo(() => new Set(selection.type === 'motifs' ? selection.ids : []), [selection]);
  const nameOf = useCallback((m) => m.name || getSourceName(m.source, ctx.lookups), [ctx.lookups]);
  const rows = useMemo(() => [...motifs].reverse().map((m) => ({ id: m.id, name: nameOf(m), motif: m })), [motifs, nameOf]);

  const viewDef = garment?.views[view];
  const regionIds = uniqueIds(viewDef?.regions).reverse();
  const borderIds = uniqueIds(viewDef?.borders);
  const labelOf = (list, id) => list?.find((r) => r.id === id)?.label ?? id;

  const moveTo = (id, toIndex) => actions.moveMotifToIndex(view, id, toIndex);
  const moveBy = (id, direction) => {
    const index = motifs.findIndex((m) => m.id === id);
    moveTo(id, direction === 'up' ? index + 1 : index - 1);
  };
  const dropOnto = (draggedId, targetId, position) => {
    const ids = motifs.map((m) => m.id);
    const next = reorderByDrop(ids, draggedId, targetId, position);
    if (next !== ids) moveTo(draggedId, next.indexOf(draggedId));
  };

  const selectMotif = (id, additive) =>
    additive ? actions.toggleMotifSelection(id) : actions.select({ type: 'motifs', ids: [id] });

  return (
    <div className="grid grid-cols-1 content-start">
      <InspectorSection id="layers-motifs" title={`Motifs · ${view}`} summary={String(motifs.length)}>
        {rows.length === 0 ? (
          <EmptyState
            size="sm"
            titleAs="h4"
            icon={Library}
            title="No placed motifs"
            description="Drag a motif from the library onto the garment, or press Enter on a library tile."
            action={
              <Button variant="secondary" size="sm" icon={Library} onClick={() => actions.openLibrary('ajrakh')}>
                Open the library
              </Button>
            }
          />
        ) : (
          <ReorderableList
            label={`Placed motifs on the ${view} view, top first`}
            items={rows}
            onDrop={dropOnto}
            onMove={moveBy}
            renderRow={(row, { onKeyDown }) => (
              <MotifLayerRow
                motif={row.motif}
                name={row.name}
                selected={selectedIds.has(row.id)}
                grouped={Boolean(row.motif.groupId)}
                onSelect={selectMotif}
                onUpdate={(patch) => actions.updateMotifs(view, [row.id], patch)}
                onKeyDown={onKeyDown}
                getAsset={ctx.getAsset}
              />
            )}
          />
        )}
      </InspectorSection>

      <InspectorSection id="layers-pieces" title="Pieces" summary={String(regionIds.length)}>
        <ul aria-label={`Garment pieces on the ${view} view`} className="grid grid-cols-1 gap-px">
          {regionIds.map((id) => {
            const style = project.regions[id];
            if (!style) return null;
            return (
              <PieceRow
                key={id}
                kind="piece"
                label={labelOf(garment.regions, id)}
                hint={wearerSideHint(id, view)}
                color={style.color}
                visible={style.visible}
                selected={selection.type === 'region' && selection.id === id}
                onSelect={() => actions.select({ type: 'region', id })}
                onToggleVisible={() => actions.updateRegion(id, { visible: !style.visible })}
              />
            );
          })}
        </ul>
      </InspectorSection>

      <InspectorSection id="layers-borders" title="Borders" summary={String(borderIds.length)}>
        <ul aria-label={`Borders on the ${view} view`} className="grid grid-cols-1 gap-px">
          {borderIds.map((id) => {
            const style = project.borders[id];
            if (!style) return null;
            return (
              <PieceRow
                key={id}
                kind="border"
                label={labelOf(garment.borders, id)}
                hint={wearerSideHint(id, view)}
                color={style.background}
                visible={style.visible}
                selected={selection.type === 'border' && selection.id === id}
                onSelect={() => actions.select({ type: 'border', id })}
                onToggleVisible={() => actions.updateBorder(id, { visible: !style.visible })}
              />
            );
          })}
        </ul>
      </InspectorSection>
    </div>
  );
}
