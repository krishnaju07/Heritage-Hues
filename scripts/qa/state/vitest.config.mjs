/*
 * State-module QA config: the project's Vite/Vitest config plus a resolver that
 * maps asset barrels which do not exist yet (built concurrently by other
 * modules) to an empty virtual module, so tests that vi.mock them can run.
 * Real barrels always win: once a module exists it resolves normally.
 * Usage (PowerShell, uppercase D:):  npx vitest run --config scripts/qa/state/vitest.config.mjs <paths>
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vite';
import base from '../../../vite.config.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const VIRTUAL = '\0hues-missing:';
// Matches both the alias form and the absolute path the alias plugin produces.
const PENDING =
  /(?:^@|[\\/]src)[\\/]((?:assets[\\/](?:prints|borders|textures|lookbook))|(?:engine[\\/](?:garment|motif|canvas|export)))$/;

const barrelExists = (relative) => {
  const dir = `${root}src/${relative.replace(/\\/g, '/')}`;
  return existsSync(`${dir}/index.js`) || existsSync(`${dir}.js`);
};

export default mergeConfig(base, {
  root,
  plugins: [
    {
      name: 'hues-missing-barrels',
      enforce: 'pre',
      resolveId(id) {
        const match = PENDING.exec(id);
        return match && !barrelExists(match[1]) ? `${VIRTUAL}${match[1]}` : null;
      },
      load(id) {
        return id.startsWith(VIRTUAL) ? 'export {};' : null;
      },
    },
  ],
});
