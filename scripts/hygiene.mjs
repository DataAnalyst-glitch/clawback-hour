// Hygiene stage of `npm run check` (foundation R1.5, R3.5, R6.3, R6.4).
// Later tasks add the test-title rule (R15.2) and the diagram check (R16.6) here.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runEnvGuard } from './env-guard.mjs';
import { gitOutput } from './git-output.mjs';

const DEP_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const EXACT = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/**
 * GATE-PIN problems for one parsed package.json.
 * @param {Record<string, unknown>} pkg
 * @param {string} file
 * @returns {string[]}
 */
export function checkPins(pkg, file) {
  /** @type {string[]} */
  const problems = [];
  for (const field of DEP_FIELDS) {
    const deps = pkg[field];
    if (deps === undefined || deps === null || typeof deps !== 'object') continue;
    for (const [name, version] of Object.entries(deps)) {
      const v = typeof version === 'string' ? version : '';
      if (EXACT.test(v) || v.startsWith('workspace:') || v.startsWith('file:')) continue;
      problems.push(`GATE-PIN ${file}: ${field}.${name} is not an exact version; pin it`);
    }
  }
  return problems;
}

const KEBAB = /^\.?[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+)+$/;
const SOURCE_EXT = /\.(?:ts|tsx|mts|cts|mjs|cjs|js|jsx)$/;
const SKIP_DIRS = new Set(['node_modules', 'dist', 'coverage', '.git']);

/**
 * @param {string} name file name without directories
 * @returns {boolean}
 */
export function isKebabCase(name) {
  return KEBAB.test(name);
}

/**
 * @param {string} path repository-relative path with forward slashes
 * @returns {boolean}
 */
export function isSourceFile(path) {
  if (!SOURCE_EXT.test(path)) return false;
  return !path.split('/').some((segment) => SKIP_DIRS.has(segment));
}

/**
 * GATE-NAME problems for source files whose names are not kebab-case.
 * @param {readonly string[]} paths
 * @returns {string[]}
 */
export function checkFileNames(paths) {
  return paths
    .filter((p) => isSourceFile(p) && !isKebabCase(basename(p)))
    .map((p) => `GATE-NAME ${p}: use kebab-case`);
}

/** @returns {string[]} tracked and untracked (not ignored) files */
function listFiles() {
  return gitOutput(['ls-files', '--cached', '--others', '--exclude-standard', '-z'], 'GATE-HYGIENE')
    .split('\0')
    .filter((p) => p !== '');
}

/**
 * @param {readonly string[]} files
 * @returns {string[]}
 */
function checkAllPins(files) {
  return files
    .filter((p) => basename(p) === 'package.json')
    .flatMap((p) => {
      /** @type {unknown} */
      let pkg;
      try {
        pkg = JSON.parse(readFileSync(p, 'utf8'));
      } catch {
        return [`GATE-PIN ${p}: cannot read or parse`];
      }
      return typeof pkg === 'object' && pkg !== null
        ? checkPins(/** @type {Record<string, unknown>} */ (pkg), p)
        : [`GATE-PIN ${p}: not a JSON object`];
    });
}

/** @returns {number} exit code */
export function main() {
  const files = listFiles();
  const problems = [...checkAllPins(files), ...checkFileNames(files), ...runEnvGuard(files)];
  for (const p of problems) process.stderr.write(`${p}\n`);
  if (problems.length === 0) process.stdout.write('hygiene ok\n');
  return problems.length === 0 ? 0 : 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
