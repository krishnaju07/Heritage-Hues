import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SEASON_IDS } from '@/constants';
import { ALL_SEASONS, LOOK_SORTS } from '../lib/looks.js';

export const VIEW_OPTIONS = Object.freeze([
  { value: 'grid', label: 'Grid' },
  { value: 'editorial', label: 'Editorial' },
]);
const VIEWS = new Set(VIEW_OPTIONS.map((v) => v.value));
const SORTS = new Set(LOOK_SORTS.map((s) => s.id));

/**
 * Layout, season filter and sort of a collection page, kept in the URL
 * (?view=editorial&season=festive&sort=name) so links like Home's "View in the lookbook" land
 * on the right view. Unknown values fall back to defaults.
 */
export function useCollectionView() {
  const [params, setParams] = useSearchParams();
  const view = VIEWS.has(params.get('view')) ? params.get('view') : 'grid';
  const season = SEASON_IDS.includes(params.get('season')) ? params.get('season') : ALL_SEASONS;
  const sort = SORTS.has(params.get('sort')) ? params.get('sort') : 'order';

  const set = useCallback(
    (key, value, fallback) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === fallback) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  );

  return {
    view,
    season,
    sort,
    setView: (value) => set('view', value, 'grid'),
    setSeason: (value) => set('season', value, ALL_SEASONS),
    setSort: (value) => set('sort', value, 'order'),
  };
}
