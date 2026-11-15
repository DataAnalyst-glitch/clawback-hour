// size-limit config (foundation R17.1 to R17.4). Measures the gzipped Initial JS listed by the Vite
// manifest, against the limit in budgets.json. A missing manifest or an empty list throws, so the
// gate can never pass on nothing.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listInitialJs } from './scripts/initial-js.mjs';

const DIST = 'apps/web/dist';

/** @param {string} path */
function readJson(path) {
  return /** @type {unknown} */ (JSON.parse(readFileSync(path, 'utf8')));
}

/** @returns {Record<string, import('./scripts/initial-js.mjs').ManifestChunk>} */
function readManifest() {
  try {
    return /** @type {Record<string, import('./scripts/initial-js.mjs').ManifestChunk>} */ (
      readJson(join(DIST, '.vite', 'manifest.json'))
    );
  } catch {
    throw new Error(
      'GATE-BUDGET: apps/web/dist/.vite/manifest.json is missing. Run `npm run build` first.',
    );
  }
}

const budgets = /** @type {{ initialJsGzipBytes: number }} */ (readJson('budgets.json'));
const files = listInitialJs(readManifest());
if (files.length === 0)
  throw new Error('GATE-BUDGET: the Vite manifest lists no initial JS files.');

export default [
  {
    name: 'initial JS',
    path: files.map((f) => join(DIST, f).replaceAll('\\', '/')),
    limit: `${String(budgets.initialJsGzipBytes)} B`,
    gzip: true,
  },
];
