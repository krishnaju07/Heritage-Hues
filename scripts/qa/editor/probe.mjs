#!/usr/bin/env node
/**
 * Editor QA probe: open a URL, wait, print the final URL, console errors and
 * a short text outline of landmarks/headings (for checking redirects and states).
 *   node scripts/qa/editor/probe.mjs <url> [--wait=4000] [--w=1440] [--h=900]
 */
import { chromium } from 'playwright';

const [url, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => rest.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(flag('w', 1440)), height: Number(flag('h', 900)) } });
const logs = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(Number(flag('wait', 4000)));
console.log('url:', page.url());
console.log('title:', await page.title());
const outline = await page.evaluate(() =>
  [...document.querySelectorAll('h1,h2,main,aside,nav,header,[role=dialog],[role=status]')]
    .map((n) => `${n.tagName.toLowerCase()}${n.getAttribute('role') ? `[${n.getAttribute('role')}]` : ''} ${n.getAttribute('aria-label') ?? ''} ${(n.textContent ?? '').trim().slice(0, 60)}`)
    .slice(0, 30),
);
console.log(outline.join('\n'));
console.log(logs.length ? logs.join('\n') : 'no console errors');
await browser.close();
