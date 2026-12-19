import { useEffect, useState } from 'react';
import { projectRepo } from '@/services';
import { reportError } from '@/utils';

/* Loaded documents keyed by id + updatedAt: a tile re-reads only after the design changes. */
const documents = new Map();
const DOCUMENT_LIMIT = 120;

const keyOf = (meta) => `${meta?.id ?? ''}|${meta?.updatedAt ?? ''}`;

function remember(key, project) {
  documents.set(key, project);
  while (documents.size > DOCUMENT_LIMIT) documents.delete(documents.keys().next().value);
}

/**
 * The full Project for a ProjectMeta (lists only hold metadata), read from the project
 * repository and cached by id + updatedAt.
 *
 * @param {{ id: string, updatedAt: string }|null} meta
 * @returns {{ project: object|null, status: 'loading'|'ready'|'missing'|'error' }}
 */
export function useSavedProject(meta) {
  const key = keyOf(meta);
  const [state, setState] = useState(() => ({
    key,
    project: documents.get(key) ?? null,
    status: documents.has(key) ? 'ready' : 'loading',
  }));
  const current =
    state.key === key
      ? state
      : {
          key,
          project: documents.get(key) ?? null,
          status: documents.has(key) ? 'ready' : 'loading',
        };

  useEffect(() => {
    if (!meta?.id || documents.has(key)) return undefined;
    let alive = true;
    projectRepo.get(meta.id).then(
      (project) => {
        if (project) remember(key, project);
        if (alive)
          setState({ key, project: project ?? null, status: project ? 'ready' : 'missing' });
      },
      (error) => {
        reportError(error, 'load project for preview');
        if (alive) setState({ key, project: null, status: 'error' });
      },
    );
    return () => {
      alive = false;
    };
    // `key` covers id and updatedAt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { project: current.project, status: current.status };
}
