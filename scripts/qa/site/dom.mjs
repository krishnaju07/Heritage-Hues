#!/usr/bin/env node
/**
 * Site QA: load a URL without waiting for network idle, then report after `--wait` ms: the
 * document title, the main landmark's first text, pending/failed requests and console errors.
 *   node scripts/qa/site/dom.mjs <url> [--wait=6000]
 */
import { chromium } from 'playwright';

const [url, ...rest] = process.argv.slice(2);
const wait = Number(rest.find((a) => a.startsWith('--wait='))?.slice(7) ?? 6000);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pending = new Map();
const lines = [];
page.on('request', (r) => pending.set(r, r.url()));
page.on('requestfinished', (r) => pending.delete(r));
page.on('requestfailed', (r) => {
  pending.delete(r);
  lines.push(`[failed] ${r.url()} ${r.failure()?.errorText ?? ''}`);
});
page.on('response', (r) => r.status() >= 400 && lines.push(`[${r.status()}] ${r.url()}`));
page.on(
  'console',
  (m) => ['error', 'warning'].includes(m.type()) && lines.push(`[console.${m.type()}] ${m.text()}`),
);
page.on('pageerror', (e) => lines.push(`[pageerror] ${e.message}`));
await page.goto(url, { waitUntil: 'commit', timeout: 60000 });
await page.waitForTimeout(wait);
const info = await page
  .evaluate(() => ({
    title: document.title,
    main:
      document
        .querySelector('main')
        ?.innerText?.slice(0, Number(new URL(location.href).searchParams.get('qa_len') ?? 160)) ??
      '(no main)',
    rooms: [...document.querySelectorAll('[data-room]')].map((n) => n.dataset.room),
  }))
  .catch((e) => ({ error: e.message }));
console.log(JSON.stringify(info));
console.log(`pending: ${[...pending.values()].slice(0, 8).join('\n  ') || 'none'}`);
console.log(lines.join('\n') || 'no errors');
await browser.close();
