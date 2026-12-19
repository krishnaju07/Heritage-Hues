#!/usr/bin/env node
/**
 * Checks that a page still boots cleanly when the Vite HMR websocket is mocked
 * (accepted, never connected to the dev server), as the e2e fixture does.
 *   node scripts/qa/e2e/hmr-probe.mjs [path]
 */
import { chromium } from 'playwright';

const path = process.argv[2] ?? '/';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const sockets = [];
await context.routeWebSocket(/.*/, (ws) => sockets.push(ws.url()));
const page = await context.newPage();
const logs = [];
page.on('console', (m) => logs.push(`${m.type()}: ${m.text().slice(0, 160)}`));
page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
await page.goto(`http://localhost:5173${path}`, { waitUntil: 'load', timeout: 120_000 });
await page.locator('h1').first().waitFor({ timeout: 120_000 });
await page.waitForTimeout(3000);
console.log('h1:', await page.locator('h1').first().innerText());
console.log('mocked sockets:', sockets);
console.log(logs.join('\n') || 'no console output');
await browser.close();
