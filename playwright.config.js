import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end + accessibility suite. Runs against an already-running dev server
 * when E2E_BASE_URL is set (default http://localhost:5173); otherwise starts
 * `vite preview` on a production build.
 * Uses the locally installed Chrome (no browser download).
 */
const useExistingServer = Boolean(process.env.E2E_BASE_URL) || process.env.E2E_REUSE !== '0';
const baseURL = process.env.E2E_BASE_URL ?? (useExistingServer ? 'http://localhost:5173' : 'http://localhost:4173');

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  outputDir: 'e2e-results',
  use: {
    baseURL,
    channel: 'chrome',
    acceptDownloads: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' }, grep: /@mobile/ },
  ],
  webServer: useExistingServer
    ? undefined
    : { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 180_000 },
});
