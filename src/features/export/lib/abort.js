/*
 * Cancellation helpers. The engine honours AbortSignal between render steps and
 * rejects with a DOMException 'AbortError' (or an AppError with an abort code);
 * the Export Studio treats both as "cancelled", never as a failure.
 */

const ABORT_CODES = new Set(['export/aborted', 'export/cancelled', 'keepsake/aborted', 'keepsake/cancelled']);

/** True when an error means the work was cancelled on purpose. */
export function isAbortError(error) {
  return error?.name === 'AbortError' || ABORT_CODES.has(error?.code);
}

/** Throw an AbortError when the signal has fired (between steps of multi-file jobs). */
export function throwIfAborted(signal) {
  if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
}
