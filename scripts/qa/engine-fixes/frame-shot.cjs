// QA probe (engine-fixes): export the bookmark frame (digital, signed) and save the PNG for review.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage();
  const errors = [];
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto('http://localhost:5173/lab.html?view=engine-render-compare&noop=1', { waitUntil: 'networkidle' });
  const res = await p.evaluate(async () => {
    const [frames, model, exp, motif, brand, door] = await Promise.all([
      import('/src/assets/garments/frames/index.js'), import('/src/model/index.js'), import('/src/engine/export/index.js'),
      import('/src/engine/motif/index.js'), import('/src/config/brand.js'), import('/src/assets/brand/doorMark.js'),
    ]);
    const results = [];
    for (const [formatId, tier] of [['bookmark', 'digital'], ['postcard', 'print']]) {
      const garment = frames.FRAMES.find((f) => f.keepsakeFormatId === formatId);
      const project = model.createProject({ garmentId: garment.id });
      const r = await exp.exportFrame({ project, garment, formatId, tier, signature: { text: brand.BRAND.keepsakeSignature, mark: door.DOOR_MARK } }, { resolvers: motif.createResolvers({}) });
      const bytes = new Uint8Array(await r.blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      results.push({ formatId, tier, width: r.width, height: r.height, pdf: Boolean(r.pdf), png: btoa(s) });
    }
    return results;
  });
  for (const r of res) {
    fs.writeFileSync(`${out}/frame-${r.formatId}-${r.tier}.png`, Buffer.from(r.png, 'base64'));
    console.log(r.formatId, r.tier, `${r.width}x${r.height}`, r.pdf ? 'pdf' : '');
  }
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await b.close();
})();
