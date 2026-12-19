import { useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ChevronDown,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Group,
  Ungroup,
} from 'lucide-react';
import { Field, IconButton, SegmentedControl } from '@/components/common';
import { InspectorSection } from '../InspectorSection.jsx';
import { countMovableUnits, groupState } from '../lib/selection.js';

const ORDER = [
  { direction: 'front', icon: ChevronsUp, label: 'Bring to front', shortcut: 'mod+shift+]' },
  { direction: 'forward', icon: ChevronUp, label: 'Bring forward', shortcut: 'mod+]' },
  { direction: 'backward', icon: ChevronDown, label: 'Send backward', shortcut: 'mod+[' },
  { direction: 'back', icon: ChevronsDown, label: 'Send to back', shortcut: 'mod+shift+[' },
];
const ALIGN = [
  { edge: 'left', icon: AlignStartVertical, label: 'Align left' },
  { edge: 'center', icon: AlignCenterVertical, label: 'Align centres' },
  { edge: 'right', icon: AlignEndVertical, label: 'Align right' },
  { edge: 'top', icon: AlignStartHorizontal, label: 'Align top' },
  { edge: 'middle', icon: AlignCenterHorizontal, label: 'Align middles' },
  { edge: 'bottom', icon: AlignEndHorizontal, label: 'Align bottom' },
];
const TARGETS = [
  { value: 'garment', label: 'Garment' },
  { value: 'selection', label: 'Selection' },
];

/**
 * Stacking order, alignment (to the garment or to the selection),
 * distribution (three or more) and grouping of the selected motifs.
 * @param {{ view: string, motifs: object[], garmentBounds: object|null, actions: object }} props
 */
export function MotifArrangeSection({ view, motifs, garmentBounds, actions }) {
  const ids = motifs.map((m) => m.id);
  const units = countMovableUnits(motifs);
  const [target, setTarget] = useState(units >= 2 ? 'selection' : 'garment');
  const toSelection = target === 'selection' && units >= 2;
  const { canGroup, canUngroup } = groupState(motifs);

  const align = (edge) => actions.alignMotifs(view, ids, edge, toSelection ? undefined : garmentBounds);

  return (
    <InspectorSection id="motif-arrange" title="Arrange">
      <div className="grid gap-1.5">
        <span className="text-label text-ink-muted">Order</span>
        <div className="flex gap-0.5" role="group" aria-label="Stacking order">
          {ORDER.map(({ direction, icon, label, shortcut }) => (
            <IconButton
              key={direction}
              icon={icon}
              size="sm"
              label={label}
              shortcut={shortcut}
              onClick={() => actions.reorderMotifs(view, ids, direction)}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-1.5">
        <Field label="Align to">
          <SegmentedControl
            value={toSelection ? 'selection' : 'garment'}
            options={TARGETS.map((t) => ({ ...t, disabled: t.value === 'selection' && units < 2 }))}
            fullWidth
            onChange={setTarget}
          />
        </Field>
        <div className="flex flex-wrap gap-0.5" role="group" aria-label="Align">
          {ALIGN.map(({ edge, icon, label }) => (
            <IconButton
              key={edge}
              icon={icon}
              size="sm"
              label={`${label} to ${toSelection ? 'selection' : 'garment'}`}
              disabled={units === 0 || (!toSelection && !garmentBounds)}
              onClick={() => align(edge)}
            />
          ))}
        </div>
        {units === 0 ? <p className="text-label text-ink-subtle">Locked motifs stay where they are.</p> : null}
      </div>

      <div className="flex items-center gap-0.5">
        <span className="mr-auto text-label text-ink-muted">Distribute</span>
        <IconButton
          icon={AlignHorizontalDistributeCenter}
          size="sm"
          label={units >= 3 ? 'Distribute across' : 'Select three or more to distribute'}
          disabled={units < 3}
          onClick={() => actions.distributeMotifs(view, ids, 'horizontal')}
        />
        <IconButton
          icon={AlignVerticalDistributeCenter}
          size="sm"
          label={units >= 3 ? 'Distribute down' : 'Select three or more to distribute'}
          disabled={units < 3}
          onClick={() => actions.distributeMotifs(view, ids, 'vertical')}
        />
      </div>

      <div className="flex items-center gap-0.5">
        <span className="mr-auto text-label text-ink-muted">Group</span>
        <IconButton icon={Group} size="sm" label="Group" shortcut="mod+g" disabled={!canGroup} onClick={() => actions.groupMotifs(view, ids)} />
        <IconButton
          icon={Ungroup}
          size="sm"
          label="Ungroup"
          shortcut="mod+shift+g"
          disabled={!canUngroup}
          onClick={() => actions.ungroupMotifs(view, ids)}
        />
      </div>
    </InspectorSection>
  );
}
