// QA probe (engine-fixes): old vs new base layer on swapped render frames, jumpsuit neckline band only.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-accelerated-2d-canvas', '--disable-gpu'] });
  const p = await b.newPage();
  await p.goto('http://localhost:5173/lab.html?view=engine-render-compare&noop=1', { waitUntil: 'networkidle' });
  const out = await p.evaluate(async () => {
    const [{ getGarment }, kit, next, oldRender, oldBase, newBase, motif, oldPool, newPool] = await Promise.all([
      import('/src/assets/garments/index.js'), import('/src/dev/views/engine-render-kit.js'), import('/src/engine/garment/index.js'),
      import('/scripts/qa/engine-fixes/baseline/garment/render.js'), import('/scripts/qa/engine-fixes/baseline/garment/baseLayer.js'),
      import('/scripts/qa/engine-fixes/baseline/garment/baseLayerExp.js'), import('/src/engine/motif/index.js'), import('/scripts/qa/engine-fixes/baseline/garment/scratch.js'), import('/src/engine/garment/scratch.js'),
    ]);
    const garment = getGarment('jumpsuit');
    const seed = kit.withSampleMotifs(kit.labProject(garment), garment, 'front');
    const hide = (id) => ({ ...seed.borders[id], visible: false });
    const project = { ...seed, borders: { ...seed.borders, 'waist-border': hide('waist-border'), 'hem-border': hide('hem-border'), 'sleeve-border': hide('sleeve-border') } };
    const scale = 2;
    const layers = { stage: false, shadow: false, base: false, prints: false, motifs: false, shading: false, texture: false, details: false };
    const assets = await next.prepareGarmentAssets(project, garment, 'front', { scale, resolvers: motif.createResolvers({}) });
    const opts = { project, garment, viewId: 'front', scale, assets, layers };
    const oldFrame = oldRender.createRenderFrame(opts);
    const newFrame = next.createRenderFrame(opts);
    const paint = (fn, frame) => {
      const c = document.createElement('canvas');
      c.width = 2400; c.height = 3000;
      fn(c.getContext('2d'), frame);
      return c.getContext('2d').getImageData(0, 0, 2400, 3000).data;
    };
    const cmp = (a, c) => { let n = 0, max = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - c[i]); if (d) { n++; max = Math.max(max, d); } } return `${n} px max ${max}`; };
    const fresh = () => { oldPool.releaseScratch(); newPool.releaseScratch(); };
    fresh();
    const ooFresh = paint(oldBase.paintBaseLayer, oldFrame);
    fresh();
    globalThis.__bandLog = [];
    const nnFresh = paint(newBase.paintBaseLayer, newFrame);
    const logNew = globalThis.__bandLog;
    globalThis.__useOldPool = true; globalThis.__bandLog = [];
    const { clearPieceCache } = await import('/src/engine/garment/pieceCache.js');
    clearPieceCache(); fresh();
    const nnOldPool = paint(newBase.paintBaseLayer, newFrame);
    const logOld = globalThis.__bandLog;
    globalThis.__useOldPool = false;
    const info = (c) => ({ size: [c.width, c.height], attrs: c.getContext('2d').getContextAttributes() });
    const poolInfo = { newBorder: info(newPool.sharedScratchPool.acquire('border', 1, 1).canvas), newMask: info(newPool.sharedScratchPool.acquire('mask', 1, 1).canvas) };
    fresh();
    paint(oldBase.paintBaseLayer, oldFrame);
    poolInfo.oldBorder = info(oldPool.acquireScratch('border', 1, 1).canvas);
    poolInfo.oldMask = info(oldPool.acquireScratch('mask', 1, 1).canvas);
    const ooUsed = paint(oldBase.paintBaseLayer, oldFrame);
    const nnUsed = paint(newBase.paintBaseLayer, newFrame);
    const oo = ooUsed;
    const nn = paint(newBase.paintBaseLayer, newFrame);
    const on = paint(oldBase.paintBaseLayer, newFrame);
    const no = paint(newBase.paintBaseLayer, oldFrame);
    const keys = Object.keys(oldFrame).filter((k) => oldFrame[k] !== newFrame[k]);
    return { logNew, logOld, newWithOldPool_vs_oldFresh: cmp(ooFresh, nnOldPool), freshOld_vs_freshNew: cmp(ooFresh, nnFresh), freshOld_vs_usedOld: cmp(ooFresh, ooUsed), usedOld_vs_usedNew: cmp(ooUsed, nnUsed), oldPainterOldFrame_vs_newNew: cmp(oo, nn), oldPainter_newFrame_vs_oo: cmp(oo, on), newPainter_oldFrame_vs_oo: cmp(oo, no), differingFrameKeys: keys, fieldCells: [oldFrame.field?.cell, newFrame.field?.cell], folds: [oldFrame.folds, newFrame.folds] };
  });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
