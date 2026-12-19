// Screenshot sweep: every route at 375/768/1280 (+ reduced motion at 1280).
// Scrolls each page through once so in-view reveals fire, then takes a full-page shot.
// Usage: node sweep.mjs <outDir> [routeFilter]   (BASE_URL env overrides http://localhost:5173)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const outDir = process.argv[2];
const filter = process.argv[3];
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';
mkdirSync(outDir, { recursive: true });

const ROUTES = [
  '/', '/create', '/create?step=choose', '/projects', '/collections',
  '/collections/where-ajrakh-meets-kalamkari', '/studio/new?garment=frame-bookmark',
  '/studio/new?garment=frame-wallpaper&look=04', '/this-page-does-not-exist',
].filter((r) => !filter || r.includes(filter));

const ALL_VIEWPORTS = [
  { name: '375', width: 375, height: 812, mobile: true },
  { name: '768', width: 768, height: 1024, mobile: true },
  { name: '1280', width: 1280, height: 800, mobile: false },
  { name: '1280rm', width: 1280, height: 800, mobile: false, reduced: true },
];
// SWEEP_VIEWPORTS=375,1280 limits the run (comma-separated names).
const only = process.env.SWEEP_VIEWPORTS?.split(',');
const VIEWPORTS = only ? ALL_VIEWPORTS.filter((v) => only.includes(v.name)) : ALL_VIEWPORTS;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const vp of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    reducedMotion: vp.reduced ? 'reduce' : 'no-preference',
  });
  for (const route of ROUTES) {
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    try {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle', timeout: 90000 });
      await page.locator('h1').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
      const studio = route.startsWith('/studio/');
      if (!studio) {
        const total = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < total; y += Math.round(vp.height * 0.7)) {
          await page.mouse.wheel(0, Math.round(vp.height * 0.7));
          await page.waitForTimeout(220);
        }
        await page.waitForTimeout(800);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.mouse.wheel(0, -100000);
      }
      await page.waitForTimeout(2500);
      const metrics = await page.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        height: document.documentElement.scrollHeight,
      }));
      const slug = route === '/' ? 'home' : route.replace(/^\//, '').replace(/[\/?=&]/g, '_');
      await page.screenshot({ path: `${outDir}/${slug}-${vp.name}.png`, fullPage: !studio });
      const noisy = errors.filter((e) => !/Reduced Motion|ERR_ABORTED|\.vite\//.test(e));
      console.log(
        `${vp.name.padEnd(7)} ${route.padEnd(28)} h=${String(metrics.height).padStart(6)} overflowX=${metrics.overflowX}` +
          (noisy.length ? `  ERRORS: ${noisy.slice(0, 3).join(' | ').slice(0, 300)}` : ''),
      );
    } catch (error) {
      console.log(`${vp.name} ${route} FAILED ${String(error).slice(0, 200)}`);
    }
    await page.close();
  }
  await context.close();
}
await browser.close();
