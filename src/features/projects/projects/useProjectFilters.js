import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getGarment } from '@/assets/garments';
import { sanitizeText } from '@/utils';
import { PROJECT_SORTS, filterProjects, sortProjects } from '../lib/projectList.js';

const SORT_IDS = new Set(PROJECT_SORTS.map((s) => s.id));
export const ALL_GARMENTS = 'all';

/**
 * Search, garment filter and sort for the Projects page, kept in the URL (?q=&garment=&sort=)
 * so Back and reloads restore the view. Values from the URL are validated.
 *
 * @param {Array<object>} projects  ProjectMeta[]
 */
export function useProjectFilters(projects) {
  const [params, setParams] = useSearchParams();
  const query = sanitizeText(params.get('q') ?? '', 80);
  const garmentParam = params.get('garment');
  const garmentId = garmentParam && getGarment(garmentParam) ? garmentParam : ALL_GARMENTS;
  const sortParam = params.get('sort');
  const sortId = SORT_IDS.has(sortParam) ? sortParam : 'recent';

  const update = useCallback(
    (key, value, fallback) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (!value || value === fallback) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const visible = useMemo(() => {
    const filtered = filterProjects(projects, {
      query,
      garmentId: garmentId === ALL_GARMENTS ? null : garmentId,
      garmentName: (id) => getGarment(id)?.name ?? '',
    });
    return sortProjects(filtered, sortId);
  }, [projects, query, garmentId, sortId]);

  return {
    query,
    garmentId,
    sortId,
    visible,
    filtered: Boolean(query) || garmentId !== ALL_GARMENTS,
    setQuery: (value) => update('q', value, ''),
    setGarmentId: (value) => update('garment', value, ALL_GARMENTS),
    setSortId: (value) => update('sort', value, 'recent'),
    clear: () => setParams(new URLSearchParams(), { replace: true }),
  };
}
