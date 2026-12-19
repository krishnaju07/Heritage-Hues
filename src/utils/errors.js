/**
 * Error with a stable code and a message that is safe to show to people.
 * Services throw it; UI shows `getErrorMessage(error)` in a toast.
 */
export class AppError extends Error {
  /**
   * @param {string} code        e.g. 'upload/too-large'
   * @param {string} userMessage plain-language message for the toast
   * @param {{ cause?: unknown }} [options]
   */
  constructor(code, userMessage, options = {}) {
    super(userMessage, options.cause ? { cause: options.cause } : undefined);
    this.name = 'AppError';
    this.code = code;
    this.userMessage = userMessage;
  }
}

/** Message for people: AppError's own text, otherwise a generic line (never internals). */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error instanceof AppError ? error.userMessage : fallback;
}

/** Log for developers without leaking to the UI. */
export function reportError(error, context) {
  if (import.meta.env?.MODE === 'test') return;
  console.error(`[hues] ${context ?? 'error'}`, error);
}
