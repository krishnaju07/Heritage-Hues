import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/common';
import { getErrorMessage, reportError } from '@/utils';
import { isAbortError } from '../lib/abort.js';
import { yieldToBrowser } from '../lib/scheduling.js';

/**
 * @typedef {object} ExportJobState
 * @property {'idle'|'running'|'done'|'cancelled'|'error'} status
 * @property {{ step: number, total: number, label: string } | null} progress
 * @property {string} message   one line for the aria-live status region
 */

const IDLE = { status: 'idle', progress: null, message: '' };

/**
 * Runs one export at a time: owns the AbortController, tracks engine progress
 * (`onProgress({ step, total, label })`), and reports the outcome in an aria-live
 * friendly message plus a toast. Cancelling is not an error. Closing the dialog
 * (unmount) cancels a running job.
 * @returns {{ state: ExportJobState, run: Function, cancel: () => void, reset: () => void, isRunning: boolean }}
 */
export function useExportJob() {
  const toast = useToast();
  const [state, setState] = useState(IDLE);
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  /**
   * @template T
   * @param {(io: { signal: AbortSignal, onProgress: (p: { step: number, total: number, label: string }) => void }) => Promise<T>} job
   * @param {{ startLabel: string, success: (result: T) => string, failure?: string }} messages
   * @returns {Promise<T | null>} null when cancelled or failed
   */
  const run = useCallback(
    async (job, messages) => {
      if (controllerRef.current) return null;
      const controller = new AbortController();
      controllerRef.current = controller;
      setState({ status: 'running', progress: { step: 0, total: 1, label: messages.startLabel }, message: messages.startLabel });
      const onProgress = (progress) => {
        if (controller.signal.aborted || !progress) return;
        const total = Math.max(1, Number(progress.total) || 1);
        const step = Math.min(total, Math.max(0, Number(progress.step) || 0));
        const label = typeof progress.label === 'string' && progress.label ? progress.label : messages.startLabel;
        setState({ status: 'running', progress: { step, total, label }, message: `${label} (step ${step} of ${total})` });
      };
      try {
        // Paint the progress state before the engine starts its (largely synchronous) render.
        await yieldToBrowser();
        if (controller.signal.aborted) throw new DOMException('Export cancelled', 'AbortError');
        const result = await job({ signal: controller.signal, onProgress });
        if (controller.signal.aborted) throw new DOMException('Export cancelled', 'AbortError');
        const message = messages.success(result);
        setState({ status: 'done', progress: null, message });
        toast.success(message);
        return result;
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) {
          setState({ status: 'cancelled', progress: null, message: 'Export cancelled.' });
          return null;
        }
        reportError(error, 'export');
        const message = getErrorMessage(error, messages.failure ?? 'The export could not be finished. Please try again.');
        setState({ status: 'error', progress: null, message });
        toast.error(message);
        return null;
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null;
      }
    },
    [toast],
  );

  const cancel = useCallback(() => controllerRef.current?.abort(), []);
  const reset = useCallback(() => {
    if (!controllerRef.current) setState(IDLE);
  }, []);

  return { state, run, cancel, reset, isRunning: state.status === 'running' };
}
