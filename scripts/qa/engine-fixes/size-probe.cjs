// QA probe (engine-fixes): does the same drawing differ on a larger canvas? (CPU canvases)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-accelerated-2d-canvas', '--disable-gpu'] });
  const p = await b.newPage();
  await p.goto('http://localhost:5173/lab.html?view=engine-render-compare&noop=1', { waitUntil: 'networkidle' });
  const out = await p.evaluate(async () => {
    const [{ getGarment }, kit, next, border, borderWarp, geometry, motif] = await Promise.all([
      import('/src/assets/garments/index.js'), import('/src/dev/views/engine-render-kit.js'), import('/src/engine/garment/index.js'),
      import('/src/engine/border/index.js'), import('/src/engine/garment/borderWarp.js'), import('/src/engine/geometry/index.js'), import('/src/engine/motif/index.js'),
    ]);
    const garment = getGarment('jumpsuit');
    const project = kit.labProject(garment);
    const view = garment.views.front;
    const entry = view.borders.find((e) => e.id === 'neckline-border');
    const style = { ...project.borders['neckline-border'], visible: true };
    const scale = 2;
    const assets = await next.prepareGarmentAssets(project, garment, 'front', { scale, resolvers: motif.createResolvers({}) });
    const getImage = next.borderImageGetter(assets);
    const bounds = borderWarp.bandBounds(borderWarp.viewBorderGeometry(entry, style.width));
    const x0 = Math.floor((bounds.x - 3) * scale), y0 = Math.floor((bounds.y - 3) * scale);
    const w = Math.ceil((bounds.x + bounds.width + 3) * scale) - x0, h = Math.ceil((bounds.y + bounds.height + 3) * scale) - y0;
    const mk = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
    const stage = (W, H, what) => {
      const [c, s] = mk(W, H);
      s.setTransform(scale, 0, 0, scale, -x0, -y0);
      if (what.includes('border')) border.paintBorder(s, { viewBorder: entry, style, scale, getImage });
      if (what.includes('clip')) { s.fillStyle = '#fff'; for (const id of entry.clip) s.fill(geometry.getPath2D(view.regions.find((r) => r.id === id).path)); }
      return s.getImageData(0, 0, w, h).data;
    };
    const cmp = (a, c) => { let n = 0, max = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - c[i]); if (d) { n++; max = Math.max(max, d); } } return `${n} px max ${max}`; };
    return {
      w, h,
      borderExactVsBig: cmp(stage(w, h, 'border'), stage(434, 605, 'border')),
      clipExactVsBig: cmp(stage(w, h, 'clip'), stage(434, 605, 'clip')),
      borderExactVsExact: cmp(stage(w, h, 'border'), stage(w, h, 'border')),
      borderBigVsBigger: cmp(stage(434, 605, 'border'), stage(1200, 1200, 'border')),
    };
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
