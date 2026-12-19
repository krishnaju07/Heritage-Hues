import { useCallback, useMemo, useState } from 'react';
import {
  createDesignOptions,
  estimateDesignOutput,
  normalizeDesignOptions,
  resolveDesignFileBase,
  validateDesignOptions,
} from '../lib/designRequests.js';

/**
 * Option state for the Design files tab. Raw choices are kept as made (so a region that
 * briefly disappears is re-selected when it returns) and normalised against the project on
 * every render, so the UI always shows a valid set.
 * @param {import('../lib/designRequests.js').DesignContext} context
 */
export function useDesignFileOptions(context) {
  const [raw, setRaw] = useState(() => createDesignOptions(context));
  const options = useMemo(() => normalizeDesignOptions(raw, context), [raw, context]);
  const validation = useMemo(() => validateDesignOptions(options, context), [options, context]);
  const estimate = useMemo(() => estimateDesignOutput(options, context), [options, context]);
  const fileBase = useMemo(() => resolveDesignFileBase(options, context), [options, context]);

  /** Merge a partial change; an untouched file name follows the new choices automatically. */
  const update = useCallback((patch) => setRaw((prev) => ({ ...prev, ...patch })), []);

  /** Typing in the file name field; an empty field returns to the generated name. */
  const setFileName = useCallback(
    (value) => setRaw((prev) => ({ ...prev, fileName: value, fileNameTouched: value.trim() !== '' })),
    [],
  );

  return { options, validation, estimate, fileBase, update, setFileName };
}
