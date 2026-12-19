import { SegmentedControl, Select } from '@/components/common';
import { LOOK_SORTS } from '../lib/looks.js';
import { VIEW_OPTIONS } from './useCollectionView.js';
import { SeasonChips } from './SeasonChips.jsx';

/**
 * Layout switch (Grid / Editorial) plus, in the grid, season chips and sort.
 *
 * @param {object} props
 * @param {ReturnType<import('./useCollectionView.js').useCollectionView>} props.state
 * @param {Array<object>} props.chips        from seasonChips()
 * @param {Array<{ id: string, label: string }>} [props.sorts=LOOK_SORTS]
 */
export function ViewControls({ state, chips, sorts = LOOK_SORTS }) {
  const grid = state.view === 'grid';
  return (
    <div className="flex flex-col gap-4 border-y border-line py-3 lg:flex-row lg:items-center">
      <SegmentedControl
        label="Layout"
        options={VIEW_OPTIONS}
        value={state.view}
        onChange={state.setView}
        size="md"
      />
      {grid ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:ml-auto">
          <SeasonChips chips={chips} value={state.season} onChange={state.setSeason} />
          <Select
            label="Sort looks"
            labelHidden
            className="w-48"
            options={sorts.map((s) => ({ value: s.id, label: s.label }))}
            value={state.sort}
            onChange={state.setSort}
            size="md"
          />
        </div>
      ) : null}
    </div>
  );
}
