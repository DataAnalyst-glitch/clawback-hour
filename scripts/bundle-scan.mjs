// Bundle scan (foundation R6.6): fails if the built bundle holds the name of any variable listed in
// `.env.example`. Reads `.env.example` and `apps/web/dist` only. Prints names and paths, never values.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const LINE = /^([A-Z][A-Z0-9_]*)=/;

/**
 * Public Firebase client config names (D100(b), T-172, T-074). They are not server-only: the web app reads them
 * by name, so they may appear in the bundle. Exactly these five; VITE_APPCHECK_DEBUG_TOKEN is NOT public and is
 * still scanned.
 */
export const PUBLIC_CLIENT_NAMES = Object.freeze([
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_APPCHECK_SITE_KEY',
]);

/**
 * Names from `.env.example` that must not appear in the bundle (every name except PUBLIC_CLIENT_NAMES).
 * @param {string} text contents of `.env.example`
 * @returns {string[]}
 */
export function envNames(text) {
  /** @type {string[]} */
  const names = [];
  for (const raw of text.split(/\r?\n/)) {
    const m = LINE.exec(raw.trim());
    if (m?.[1] !== undefined && !PUBLIC_CLIENT_NAMES.includes(m[1])) names.push(m[1]);
  }
  return names;
}

/**
 * @param {readonly string[]} names
 * @param {readonly { path: string, text: string }[]} files
 * @returns {{ path: string, name: string }[]}
 */
export function findServerNames(names, files) {
  /** @type {{ path: string, name: string }[]} */
  const hits = [];
  for (const f of files) {
    for (const name of names) if (f.text.includes(name)) hits.push({ path: f.path, name });
  }
  return hits;
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
function listJs(dir) {
  /** @type {string[]} */
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listJs(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

function main() {
  const names = envNames(readFileSync('.env.example', 'utf8'));
  let paths;
  try {
    paths = listJs('apps/web/dist');
  } catch {
    console.error('GATE-BUDGET apps/web/dist is missing. Run `npm run build` first.');
    return 1;
  }
  if (paths.length === 0) {
    console.error('GATE-BUDGET no JavaScript found in apps/web/dist.');
    return 1;
  }
  const hits = findServerNames(
    names,
    paths.map((p) => ({ path: p, text: readFileSync(p, 'utf8') })),
  );
  for (const h of hits) console.error(`GATE-BUDGET server-only name ${h.name} found in ${h.path}`);
  if (hits.length === 0)
    console.log(`bundle-scan: ${String(paths.length)} files, no server-only names`);
  return hits.length === 0 ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main();
