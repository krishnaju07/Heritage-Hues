import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of [1024, 1280, 1440, 1920]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem('hues:welcomed', '1'));
  const page = await ctx.newPage();
  await page.goto('http://localhost:5173/', { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('#home-title', { timeout: 120000 });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const h = document.querySelector('#home-title');
    const cs = getComputedStyle(h);
    const m = (t, italicWord) => {
      const s = document.createElement('span');
      s.style.cssText = `font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight};letter-spacing:${cs.letterSpacing};white-space:nowrap;position:absolute;visibility:hidden`;
      s.innerHTML = t;
      document.body.appendChild(s);
      const width = s.getBoundingClientRect().width;
      s.remove();
      return Math.round(width);
    };
    return { fontSize: cs.fontSize, col: Math.round(h.getBoundingClientRect().width), ajrakhMeets: m('<em style="font-style:italic;font-weight:400">Ajrakh</em> Meets'), meetsKal: m('Meets Kalamkari'), whereAjrakh: m('Where <em style="font-style:italic;font-weight:400">Ajrakh</em>'), kal: m('Kalamkari') };
  });
  console.log(w, JSON.stringify(r));
  await ctx.close();
}
await browser.close();
