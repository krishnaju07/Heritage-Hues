import { test as base, expect } from '@playwright/test';

/**
 * Wait used for the first heading after a navigation. Lazy route chunks are transformed on
 * demand by the shared dev server, which can take well over the default expect timeout.
 */
export const COLD_LOAD = Object.freeze({ timeout: 150_000 });

/** Titles of the router's error screen (src/app/RouteError.jsx). */
const ROUTE_ERROR_TITLE = /^(Something went wrong in this room|A new version is ready)$/;

/**
 * Wait for a page to arrive after a navigation, and fail at once (instead of after the
 * cold-load timeout) when the route crashed into the router's error screen.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} arrived  e.g. the page heading
 */
export async function waitForRoom(page, arrived) {
  const routeError = page.getByRole('heading', { level: 1, name: ROUTE_ERROR_TITLE });
  await expect(arrived.or(routeError).first()).toBeAttached(COLD_LOAD);
  // One read, no polling: the room has arrived, so this is final (and a busy main thread
  // rendering a garment cannot make a polling assertion time out).
  expect(await routeError.count(), 'the route rendered the router error screen').toBe(0);
}

/**
 * @typedef {object} Fixtures
 * @property {string[]} consoleErrors  console.error output and uncaught page errors, first line each
 */

/*
 * Fixture callbacks name Playwright's `use` argument `provide`: the repo's react-hooks lint
 * rule would read a call to `use(...)` as a React hook.
 */
/** @type {import('@playwright/test').TestType<Fixtures, {}>} */
export const test = base.extend({
  /*
   * The suite runs against a shared dev server whose sources keep changing. Vite would
   * hot-reload those edits into the page under test (remounting providers mid-test), so the
   * HMR websocket is answered by a mock that never connects to the server. Module requests
   * still go to the dev server as usual; the app itself opens no websockets.
   */
  context: async ({ context }, provide) => {
    await context.routeWebSocket(/.*/, () => {});
    await provide(context);
  },

  consoleErrors: async ({ page }, provide) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text().split('\n')[0]);
    });
    page.on('pageerror', (error) => errors.push(`Uncaught: ${error.message}`));
    await provide(errors);
  },
});

export { expect };
