import { chromium } from '@playwright/test';

/** Routes whose module graphs cover nearly the whole app (site, studio, lookbook). */
const WARM_ROUTES = ['/', '/studio/new?garment=kurta', '/collections/where-ajrakh-meets-kalamkari'];
const COLD_LOAD_MS = 180_000;

/**
 * Runs once before the suite. It checks that the dev server is up (the suite never starts
 * one), then opens the main routes once so Vite has transformed every module before
 * tests run in parallel. Without this, the first studio loads compete for a cold server
 * and can take over a minute.
 * @param {import('@playwright/test').FullConfig} config
 */
export default async function globalSetup(config) {
  const baseURL = config.projects[0]?.use?.baseURL;
  const reachable = await fetch(baseURL)
    .then((response) => response.ok)
    .catch(() => false);
  if (!reachable) {
    throw new Error(
      `The dev server is not reachable at ${baseURL}. Start it with "npm run dev" or set E2E_BASE_URL; the suite never starts a server.`,
    );
  }

  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const context = await browser.newContext();
    await context.routeWebSocket(/.*/, () => {});
    const page = await context.newPage();
    for (const path of WARM_ROUTES) {
      await page.goto(new URL(path, baseURL).href, { timeout: COLD_LOAD_MS });
      await page
        .getByRole('heading', { level: 1 })
        .first()
        .waitFor({ state: 'attached', timeout: COLD_LOAD_MS });
    }
  } finally {
    await browser.close();
  }
}
