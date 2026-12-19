import { test as base, expect } from '@playwright/test';

/**
 * @typedef {object} Fixtures
 * @property {string[]} consoleErrors  console.error output and uncaught page errors, first line each
 */

/** @type {import('@playwright/test').TestType<Fixtures, {}>} */
export const test = base.extend({
  /*
   * The suite runs against a shared dev server whose sources keep changing. Vite would
   * hot-reload those edits into the page under test (remounting providers mid-test), so the
   * HMR websocket is answered by a mock that never connects to the server. Module requests
   * still go to the dev server as usual; the app itself opens no websockets.
   */
  context: async ({ context }, use) => {
    await context.routeWebSocket(/.*/, () => {});
    await use(context);
  },

  consoleErrors: async ({ page }, use) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text().split('\n')[0]);
    });
    page.on('pageerror', (error) => errors.push(`Uncaught: ${error.message}`));
    await use(errors);
  },
});

export { expect };
