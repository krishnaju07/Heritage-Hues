import { useMemo, useRef, useState } from 'react';
import { useLatest } from './useLatest.js';

const NO_TYPES = [];

/** True when a drag carries files (not text, links or in-app motif payloads). */
function carriesFiles(event) {
  const types = event.dataTransfer?.types;
  return Boolean(types && Array.from(types).includes('Files'));
}

/**
 * Whether a file matches an accept list of MIME types ('image/png'), MIME
 * families ('image/*') or extensions ('.svg'). An empty list accepts everything.
 * @param {{ name?: string, type?: string }} file
 * @param {string[]} accept
 */
export function fileMatchesAccept(file, accept) {
  if (!accept || accept.length === 0) return true;
  const type = String(file?.type ?? '').toLowerCase();
  const name = String(file?.name ?? '').toLowerCase();
  return accept.some((rawRule) => {
    const rule = String(rawRule).trim().toLowerCase();
    if (!rule) return false;
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/**
 * Split dropped files into accepted and rejected ones.
 * @param {File[]} files
 * @param {string[]} accept
 * @param {boolean} multiple when false only the first acceptable file is kept
 * @returns {{ accepted: File[], rejected: Array<{ file: File, reason: 'type' | 'count' }> }}
 */
export function partitionFiles(files, accept, multiple = true) {
  const accepted = [];
  const rejected = [];
  for (const file of files) {
    if (!fileMatchesAccept(file, accept)) rejected.push({ file, reason: 'type' });
    else if (!multiple && accepted.length > 0) rejected.push({ file, reason: 'count' });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

/**
 * Turn any element into a file drop zone.
 *
 * @param {object} options
 * @param {string[]} [options.accept] MIME types, 'image/*' families or '.ext' extensions
 * @param {(files: File[]) => void} options.onFiles accepted files
 * @param {(rejected: Array<{ file: File, reason: 'type' | 'count' }>) => void} [options.onReject]
 * @param {boolean} [options.multiple=true]
 * @param {boolean} [options.disabled=false]
 * @returns {{ isOver: boolean, dropProps: object }} spread `dropProps` on the drop zone
 */
export function useFileDrop({ accept = NO_TYPES, onFiles, onReject, multiple = true, disabled = false }) {
  const [isOver, setIsOver] = useState(false);
  const depthRef = useRef(0);
  const latest = useLatest({ accept, onFiles, onReject, multiple });

  const dropProps = useMemo(() => {
    const reset = () => {
      depthRef.current = 0;
      setIsOver(false);
    };
    return {
      onDragEnter(event) {
        if (disabled || !carriesFiles(event)) return;
        event.preventDefault();
        // Children fire their own enter/leave pairs; count depth to avoid flicker.
        depthRef.current += 1;
        setIsOver(true);
      },
      onDragOver(event) {
        if (disabled || !carriesFiles(event)) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      },
      onDragLeave(event) {
        if (disabled || !carriesFiles(event)) return;
        depthRef.current = Math.max(0, depthRef.current - 1);
        if (depthRef.current === 0) setIsOver(false);
      },
      onDrop(event) {
        if (disabled || !carriesFiles(event)) return;
        event.preventDefault();
        reset();
        const files = Array.from(event.dataTransfer?.files ?? []);
        const { accept: rules, multiple: many, onFiles: handleFiles, onReject: handleReject } = latest.current;
        const { accepted, rejected } = partitionFiles(files, rules, many);
        if (accepted.length > 0) handleFiles?.(accepted);
        if (rejected.length > 0) handleReject?.(rejected);
      },
    };
  }, [disabled, latest]);

  return { isOver: isOver && !disabled, dropProps };
}
