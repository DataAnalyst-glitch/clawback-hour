// Disk file lister (foundation R1.5). Git cannot start in the Kiro Windows sandbox, so the hygiene
// stage can opt in (CLAWBACK_HYGIENE_NO_GIT=1) to list files by walking the disk and applying the
// root and nested .gitignore files. It reads folders and .gitignore files only.
import ignore from 'ignore';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * @typedef {{ base: string, matcher: ReturnType<typeof ignore> }} Rules
 *   base is '' for the root, or a forward-slash folder path ending in '/'.
 */

/**
 * @param {string} path
 * @returns {string | null} file text, or null when the file does not exist
 */
function readOptional(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (err) {
    if (err instanceof Error && 'code' in err && err.code === 'ENOENT') return null;
    throw new Error(`GATE-HYGIENE ${path}: cannot read`, { cause: err });
  }
}

/**
 * @param {readonly Rules[]} stack
 * @param {string} rel forward-slash path from the root
 * @param {boolean} isDir
 * @returns {boolean}
 */
function isIgnored(stack, rel, isDir) {
  return stack.some(({ base, matcher }) => {
    const local = rel.slice(base.length);
    return matcher.ignores(isDir ? `${local}/` : local);
  });
}

/**
 * Folders the lister may skip when the sandbox refuses to read them (EPERM or EACCES). Root-level,
 * exact, case-sensitive. Nothing else is skippable.
 * @type {readonly string[]}
 */
export const SKIPPABLE_FOLDERS = ['.kiro/settings'];

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * True only when the sandbox mode is on (CLAWBACK_HYGIENE_NO_GIT is exactly "1") AND reading
 * .kiro/settings fails with EPERM or EACCES. Any other case, including ENOENT, gives false. Tests
 * that read .kiro/settings use it to skip the same way hygiene does.
 * @param {{ readdir?: typeof readdirSync }} [options]
 * @returns {boolean}
 */
export function settingsBlockedBySandbox(options = {}) {
  const { readdir = readdirSync } = options;
  if (process.env.CLAWBACK_HYGIENE_NO_GIT !== '1') return false;
  try {
    readdir(join(REPO_ROOT, '.kiro', 'settings'), { withFileTypes: true });
  } catch (err) {
    return isPermissionError(err);
  }
  return false;
}

/**
 * @typedef {{
 *   readdir: typeof readdirSync,
 *   onSkip: (folder: string) => void,
 * }} Reader
 */

/**
 * @param {unknown} err
 * @returns {boolean}
 */
function isPermissionError(err) {
  return err instanceof Error && 'code' in err && (err.code === 'EPERM' || err.code === 'EACCES');
}

/**
 * @param {string} root
 * @param {string} relDir forward-slash folder path from the root, '' for the root
 * @param {readonly Rules[]} parentStack
 * @param {string[]} out
 * @param {Reader} reader
 */
function walk(root, relDir, parentStack, out, reader) {
  const dir = relDir === '' ? root : join(root, ...relDir.split('/'));
  /** @type {import('node:fs').Dirent[]} */
  let entries;
  try {
    entries = reader.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (isPermissionError(err) && SKIPPABLE_FOLDERS.includes(relDir)) {
      reader.onSkip(relDir);
      return;
    }
    throw new Error(`GATE-HYGIENE ${relDir === '' ? '.' : relDir}: cannot read folder`, {
      cause: err,
    });
  }
  const text = readOptional(join(dir, '.gitignore'));
  const stack =
    text === null
      ? parentStack
      : [...parentStack, { base: relDir === '' ? '' : `${relDir}/`, matcher: ignore().add(text) }];
  for (const entry of entries) {
    if (entry.name === '.git') continue;
    const rel = relDir === '' ? entry.name : `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (!isIgnored(stack, rel, true)) walk(root, rel, stack, out, reader);
    } else if (entry.isFile() && !isIgnored(stack, rel, false)) {
      out.push(rel);
    }
  }
}

/**
 * Files only, forward-slash paths relative to root, sorted by UTF-16 code unit.
 * @param {string} root
 * @param {{ readdir?: typeof readdirSync, onSkip?: (folder: string) => void }} [options]
 * @returns {string[]}
 */
export function listFilesFromDisk(root, options = {}) {
  const { readdir = readdirSync, onSkip = () => {} } = options;
  /** @type {string[]} */
  const out = [];
  walk(root, '', [], out, { readdir, onSkip });
  return out.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
