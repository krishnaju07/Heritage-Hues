#!/usr/bin/env node
/**
 * Site QA: walk Atelier (Home) → Projects → Collections → a collection → Atelier by clicking
 * links, and record the room-to-room doorframe transition (src/app/transitions/RoomTransition.jsx)
 * on every hop: per-animation-frame samples of the page slots, the header of each slot and the
 * scroll position, plus screenshots part-way through.
 *
 *   node scripts/qa/fix-site/transition.mjs <outDir> [--w=1440] [--h=900] [--mobile] [--dark]
 *     [--scroll=1200]   scroll the leaving page this far before each click
 *     [--slow=1]        slow the page clock (performance.now and animation frames) this many
 *                       times, so screenshots can catch the middle of the 0.7 s animation
 *     [--scrollbars]    show classic scrollbars (headless Chrome hides them by default)
 *
 * Prints one JSON summary per hop. Seeds one collection with two looks through the app's own
 * model and repositories (fresh browser context, so nothing is left behind).
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [outDir, ...rest] = process.argv.slice(2);
if (!outDir) {
  console.error('usage: node scripts/qa/fix-site/transition.mjs <outDir> [options]');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });
const flag = (name, fallback) => {
  const hit = rest.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const mobile = rest.includes('--mobile');
const dark = rest.includes('--dark');
const width = Number(flag('w', mobile ? 390 : 1440));
const height = Number(flag('h', mobile ? 844 : 900));
const scrollBefore = Number(flag('scroll', 1200));
const origin = 'http://localhost:5173';
const slow = Math.max(1, Number(flag('slow', 1)));
const scrollbars = rest.includes('--scrollbars');
const tag = `${width}${dark ? 'd' : ''}${slow > 1 ? `-x${slow}` : ''}${scrollbars ? '-sb' : ''}`;

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  ...(scrollbars ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}),
});
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  isMobile: mobile,
  hasTouch: mobile,
  colorScheme: dark ? 'dark' : 'light',
});
await context.addInitScript((isDark) => {
  window.localStorage.setItem('hues:theme', isDark ? 'dark' : 'light');
  window.sessionStorage.setItem('hues:welcomed', '1');
}, dark);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
const hmr = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text().split('\n')[0]}`);
  // Other agents edit the code while this runs: hot updates explain dev-only errors.
  else if (m.text().startsWith('[vite]')) hmr.push(m.text().slice(0, 160));
});

/**
 * Slow motion for QA only, applied once the site has loaded: Framer Motion reads animation time
 * from performance.now on every frame, so a slower clock slows the doorframe by `factor`.
 */
const slowDown = (factor) =>
  page.evaluate((f) => {
    if (f <= 1 || window.__slowed) return;
    const realNow = performance.now.bind(performance);
    const start = realNow();
    performance.now = () => start + (realNow() - start) / f;
    window.__slowed = true;
  }, factor);

async function seed() {
  await page.goto(`${origin}/lab.html`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => document.querySelector('#root')?.childElementCount > 0, null, {
    timeout: 120000,
  });
  return page.evaluate(async () => {
    const services = await import('/src/services/index.js');
    const model = await import('/src/model/index.js');
    const collection = model.createCollection({ name: 'Doorway Test', season: 'festive' });
    const ids = [];
    for (const garmentId of ['kurta', 'saree']) {
      const project = model.setProjectCollection(
        model.createProject({ garmentId, name: `Doorway ${garmentId}` }),
        collection.id,
      );
      ids.push((await services.projectRepo.save(project)).id);
    }
    await services.collectionRepo.save({ ...collection, projectIds: ids });
    return collection.id;
  });
}

/** Start sampling every animation frame in the page until stopped. */
const startSampling = () =>
  page.evaluate(() => {
    window.__samples = [];
    const t0 = performance.now();
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) };
    };
    const tick = () => {
      const rooms = [...document.querySelectorAll('[data-room]')].map((room) => ({
        role: room.dataset.room,
        position: getComputedStyle(room).position,
        clip: room.style.clipPath || null,
        opacity: room.style.opacity || null,
        inner: room.firstElementChild?.style.transform || null,
        header: rect(room.querySelector('header')),
        main: rect(room.querySelector('main')),
        h1: room.querySelector('h1')?.textContent?.trim().slice(0, 40) ?? null,
      }));
      window.__samples.push({
        t: Math.round(performance.now() - t0),
        scrollY: Math.round(window.scrollY),
        docH: document.documentElement.scrollHeight,
        cw: document.documentElement.clientWidth,
        rooms,
      });
      if (!window.__stopSampling) requestAnimationFrame(tick);
    };
    window.__stopSampling = false;
    requestAnimationFrame(tick);
  });

async function hop(name, clickSelector) {
  await page.evaluate((y) => window.scrollTo(0, y), scrollBefore);
  await page.waitForTimeout(600);
  const before = await page.evaluate(() => ({
    path: location.pathname,
    scrollY: Math.round(scrollY),
    cw: document.documentElement.clientWidth,
  }));
  await startSampling();
  await page.click(clickSelector, { timeout: 15000 });
  const shots = [];
  const step = slow > 1 ? Math.round((720 * slow) / 5) : 150;
  for (let i = 1; i <= 4; i += 1) {
    await page.waitForTimeout(step);
    const file = `${outDir}/${name}-${tag}-${i}.png`;
    await page.screenshot({ path: file });
    shots.push(file);
  }
  await page.waitForTimeout(1600 * slow);
  const file = `${outDir}/${name}-${tag}-end.png`;
  await page.screenshot({ path: file });
  shots.push(file);
  const samples = await page.evaluate(() => {
    window.__stopSampling = true;
    return window.__samples;
  });
  const after = await page.evaluate(() => ({
    path: location.pathname,
    scrollY: Math.round(scrollY),
    cw: document.documentElement.clientWidth,
    rooms: [...document.querySelectorAll('[data-room]')].map((r) => r.dataset.room),
    headerTop: Math.round(
      document.querySelector('[data-room] header')?.getBoundingClientRect().top ?? -1,
    ),
    focus: document.activeElement?.id || document.activeElement?.tagName,
  }));
  const during = samples.filter((s) => s.rooms.length > 1);
  const leavingHeaderTops = [
    ...new Set(during.map((s) => s.rooms.find((r) => r.role === 'leaving')?.header?.top)),
  ];
  const enteringHeaderTops = [
    ...new Set(during.map((s) => s.rooms.find((r) => r.role === 'entering')?.header?.top)),
  ];
  console.log(
    JSON.stringify(
      {
        hop: name,
        before,
        after,
        frames: samples.length,
        transitionFrames: during.length,
        transitionMs: during.length ? during[during.length - 1].t - during[0].t : 0,
        scrollYDuring: [...new Set(during.map((s) => s.scrollY))],
        clientWidthDuring: [...new Set(during.map((s) => s.cw))],
        emptyEnteringMs: (() => {
          const empty = during.filter((s) => !s.rooms.find((r) => r.role === 'entering')?.h1);
          return empty.length ? empty[empty.length - 1].t - during[0].t : 0;
        })(),
        leavingHeaderTops,
        enteringHeaderTops,
        firstTransitionFrame: during[0] ?? null,
        lastTransitionFrame: during[during.length - 1] ?? null,
        firstSettledFrame:
          samples.find(
            (s, i) => i > 0 && s.rooms.length === 1 && samples[i - 1].rooms.length > 1,
          ) ?? null,
        shots,
      },
      null,
      1,
    ),
  );
}

try {
  const collectionId = await seed();
  await page.goto(`${origin}/`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('main#main h1', { timeout: 120000 });
  await page.waitForTimeout(3000);
  await slowDown(slow);
  const nav = mobile ? null : 'header nav[aria-label="Main"]';
  if (mobile) {
    // Phone: the nav lives in the menu; use in-page links instead.
    await hop('home-to-projects', 'main a[href="/projects"]');
    await hop('projects-to-collections', 'footer a[href="/collections"]');
  } else {
    await hop('home-to-projects', `${nav} a[href="/projects"]`);
    await hop('projects-to-collections', `${nav} a[href="/collections"]`);
  }
  await page.waitForSelector(`main a[href="/collections/${collectionId}"]`, { timeout: 60000 });
  await hop('collections-to-collection', `main h3 a[href="/collections/${collectionId}"]`);
  await hop('collection-to-atelier', mobile ? 'footer a[href="/"]' : `${nav} a[href="/"]`);
} catch (error) {
  errors.push(`[script] ${error.message.split('\n')[0]}`);
  process.exitCode = 1;
} finally {
  if (hmr.length) console.log(`vite messages during the run:\n${hmr.join('\n')}`);
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await browser.close();
}
