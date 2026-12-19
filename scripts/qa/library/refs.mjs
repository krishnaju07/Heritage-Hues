#!/usr/bin/env node
/**
 * Library QA: find library ids referenced by other modules' source and report any that the
 * library does not define (motifs, print presets, border presets, textures, palettes).
 *   node scripts/qa/library/refs.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const own = ['src/assets/motifs', 'src/assets/prints', 'src/assets/borders', 'src/assets/textures', 'src/assets/palettes', 'src/dev/views/library'];
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|jsx)$/.test(name)) files.push(p);
  }
};
walk('src');

const load = async (p) => import(pathToFileURL(join(process.cwd(), p)).href);
const motifIds = new Set();
for (const family of ['ajrakh', 'kalamkari', 'floral', 'paisley', 'geometric']) {
  const mod = await load(`src/assets/motifs/${family}/index.js`);
  Object.values(mod).flat().forEach((m) => m?.id && motifIds.add(m.id));
}
const ids = (text, re) => [...text.matchAll(re)].map((m) => m[1]);
const ID = /['"`]((?:ajrakh|kalamkari|floral|paisley|geometric|archive|classic|look)-[a-z0-9-]+)['"`]/g;
const known = new Set([...motifIds]);
for (const dir of ['prints', 'borders']) {
  for (const f of readdirSync(`src/assets/${dir}`).filter((n) => /^(?!_).*\.js$/.test(n) && !n.includes('test') && n !== 'index.js')) {
    const text = readFileSync(`src/assets/${dir}/${f}`, 'utf8');
    for (const m of text.matchAll(/id: ['"]([a-z0-9-]+)['"]/g)) known.add(m[1]);
    for (const m of text.matchAll(/archive\('(\d\d)'/g)) known.add(`archive-${m[1]}`);
  }
}
const missing = new Map();
for (const f of files) {
  const rel = relative(process.cwd(), f).replaceAll('\\', '/');
  if (own.some((o) => rel.startsWith(o))) continue;
  const text = readFileSync(f, 'utf8');
  for (const id of ids(text, ID)) {
    if (known.has(id) || /-(?:\d+|saree|dupatta)$/.test(id) && !id.startsWith('archive-0') && !id.startsWith('archive-1')) continue;
    if (!known.has(id)) missing.set(id, [...(missing.get(id) ?? []), rel]);
  }
}
console.log(`known library ids: ${known.size}`);
for (const [id, where] of missing) console.log(`unknown: ${id}  ← ${[...new Set(where)].join(', ')}`);
if (missing.size === 0) console.log('every referenced library id exists');
