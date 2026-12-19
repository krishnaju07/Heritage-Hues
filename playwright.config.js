import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end + accessibility suite (e2e/). It runs against the dev server that is already
 * running (default http://localhost:5173, override with E2E_BASE_URL) and never starts one:
 * Vite allows a single dev server per project. Uses the locally installed Chrome.
 *
 * Isolation: every test gets a new browser context, so IndexedDB, localStorage and
 * sessionStorage start empty. The fixtures in e2e/support/fixtures.js also mock Vite's HMR
 * websocket so edits made to the source while the suite runs cannot hot-reload a page
 * mid-test.
 *
 * Timeouts are generous on purpose: the shared dev server is heavily loaded and a cold
 * studio load can take 20–30 s.
 */
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.js',
  globalSetup: './e2e/support/global-setup.js',
  timeout: 240_000,
  expect: { timeout: 45_000 },
  fullyParallel: true,
  // Two workers: more would starve the shared dev server and make cold loads time out.
  workers: 2,
  /*
   * One retry: while other people edit the sources, Vite's module graph is briefly
   * inconsistent (two copies of a module behind different ?t= stamps), which crashes a
   * route for a few seconds. Such a retry is reported as "flaky", never hidden; assertions
   * are never relaxed.
   */
  retries: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  outputDir: 'e2e-results',
  use: {
    baseURL,
    channel: 'chrome',
    acceptDownloads: true,
    actionTimeout: 45_000,
    navigationTimeout: 120_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel: 'chrome' },
      grep: /@mobile/,
    },
  ],
});
