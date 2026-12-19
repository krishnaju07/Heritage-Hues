import { SearchField, SegmentedControl, Select } from '@/components/common';
import { GARMENTS } from '@/assets/garments';
import { PROJECT_SORTS, garmentsInUse } from '../lib/projectList.js';
import { ALL_GARMENTS } from './useProjectFilters.js';

const SORT_OPTIONS = PROJECT_SORTS.map((s) => ({
  value: s.id,
  label: s.id === 'recent' ? 'Recent' : 'Name',
}));

/**
 * Search, garment filter and sort above the projects grid.
 * @param {{ projects: Array<object>, filters: ReturnType<import('./useProjectFilters.js').useProjectFilters> }} props
 */
export function ProjectsToolbar({ projects, filters }) {
  const used = garmentsInUse(
    projects,
    GARMENTS.map((g) => g.id),
  );
  const garmentOptions = [
    { value: ALL_GARMENTS, label: 'All garments' },
    ...GARMENTS.filter((g) => used.includes(g.id)).map((g) => ({ value: g.id, label: g.name })),
  ];

  return (
    <div className="flex flex-col gap-3 border-y border-line py-3 sm:flex-row sm:items-center">
      <SearchField
        className="sm:w-72"
        label="Search designs"
        placeholder="Search by name or garment"
        value={filters.query}
        onChange={filters.setQuery}
        onClear={() => filters.setQuery('')}
        size="md"
      />
      <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
        <Select
          label="Garment"
          labelHidden
          className="w-44"
          options={garmentOptions}
          value={filters.garmentId}
          onChange={filters.setGarmentId}
          size="md"
        />
        <SegmentedControl
          label="Sort by"
          options={SORT_OPTIONS}
          value={filters.sortId}
          onChange={filters.setSortId}
          size="md"
        />
      </div>
    </div>
  );
}
