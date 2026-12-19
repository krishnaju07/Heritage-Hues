import { useCallback, useMemo, useState } from 'react';
import { createKeepsakeOptions, normalizeKeepsakeOptions, validateKeepsakeOptions } from '../lib/keepsakeRequests.js';

/**
 * Option state for the Keepsakes tab, normalised against the project, formats and templates
 * on every render.
 * @param {import('../lib/keepsakeRequests.js').KeepsakeContext} context
 */
export function useKeepsakeOptions(context) {
  const [raw, setRaw] = useState(() => createKeepsakeOptions(context));
  const options = useMemo(() => normalizeKeepsakeOptions(raw, context), [raw, context]);
  const validation = useMemo(() => validateKeepsakeOptions(options, context), [options, context]);
  const update = useCallback((patch) => setRaw((prev) => ({ ...prev, ...patch })), []);
  return { options, validation, update };
}
