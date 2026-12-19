import { expect } from './fixtures.js';

/**
 * Wait until nothing on the page is mid-animation: no finite Web Animation running and no
 * inline opacity (Framer Motion) changing between two frames. Infinite loops such as
 * spinners are ignored. Contrast checks on half-faded text would otherwise be wrong.
 * @param {import('@playwright/test').Page} page
 */
export async function waitForMotionToSettle(page) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
          const running = document
            .getAnimations()
            .filter(
              (a) =>
                a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity,
            );
          const opacities = () =>
            [...document.querySelectorAll('[style*="opacity"]')]
              .map((el) => el.style.opacity)
              .join(',');
          const before = opacities();
          await frame();
          await frame();
          return running.length === 0 && before === opacities();
        }),
      { message: 'animations should finish', timeout: 30_000 },
    )
    .toBe(true);
}

/**
 * Scroll through the whole page once so scroll-triggered reveals (Reveal / Stagger with
 * whileInView) run, return to the top and wait for the motion to finish.
 * @param {import('@playwright/test').Page} page
 */
export async function revealWholePage(page) {
  await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
    const step = Math.max(200, Math.round(window.innerHeight * 0.75));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await frame();
      await frame();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await frame();
  });
  await waitForMotionToSettle(page);
}
