// Env guard (foundation R6.1 to R6.5). Reads `.env.example` and the git file list only.
// It never opens, reads or prints any other `.env` file, and never prints a value.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

/** Names that `.env.example` must list (foundation R6.2). */
export const REQUIRED_NAMES = Object.freeze([
  'AI_PROVIDER_API_KEY',
  'AI_DAILY_SPEND_CAP_USD',
  'AI_KILL_SWITCH',
  'AI_TIMEOUT_MS',
  'RATE_LIMIT_PER_IP_PER_MIN',
  'RATE_LIMIT_PER_CASE_PER_MIN',
  'DEMO_MODE',
  'PACK_SIGNING_PUBLIC_KEY',
  'APP_BASE_URL',
]);

const LINE = /^([A-Z][A-Z0-9_]*)=(.*)$/;
const PLACEHOLDER = /^<[A-Za-z0-9_ -]+>$/;
const KEY_PREFIX = /sk-|AKIA|ghp_/;
const BASE64_RUN = /[A-Za-z0-9+/=]{32,}/;

/**
 * True when a value may appear in `.env.example`: empty, or `<placeholder>` that does not look like a key.
 * @param {string} value
 * @returns {boolean}
 */
export function isAllowedValue(value) {
  if (value === '') return true;
  return PLACEHOLDER.test(value) && !KEY_PREFIX.test(value) && !BASE64_RUN.test(value);
}

/**
 * Problems in the text of `.env.example`. Messages name the line and variable, never the value.
 * @param {string} text
 * @returns {string[]}
 */
export function checkEnvExample(text) {
  /** @type {string[]} */
  const problems = [];
  const seen = new Set();
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const m = LINE.exec(line);
    const name = m?.[1];
    const value = m?.[2];
    if (name === undefined || value === undefined) {
      problems.push(
        `GATE-ENV .env.example line ${String(i + 1)}: expected NAME= or NAME=<placeholder>`,
      );
      return;
    }
    seen.add(name);
    if (!isAllowedValue(value)) {
      problems.push(
        `GATE-ENV .env.example line ${String(i + 1)} (${name}): value must be empty or <placeholder>`,
      );
    }
  });
  for (const name of REQUIRED_NAMES) {
    if (!seen.has(name)) problems.push(`GATE-ENV .env.example: missing ${name}`);
  }
  return problems;
}

/**
 * Problems for tracked secret files: `.env` or `.env.*` other than `.env.example` (foundation R6.4).
 * @param {readonly string[]} paths
 * @returns {string[]}
 */
export function checkTrackedFiles(paths) {
  return paths
    .filter((p) => {
      const name = basename(p).toLowerCase();
      if (name === '.env.example') return false;
      return (
        name === '.env' || name === '.envrc' || name.startsWith('.env.') || name.endsWith('.env')
      );
    })
    .map((p) => `GATE-ENV tracked secret file: ${p}`);
}

/**
 * Runs both checks for the hygiene stage. `listFiles` comes from `git ls-files`.
 * @param {readonly string[]} trackedFiles
 * @param {string} [examplePath]
 * @returns {string[]}
 */
export function runEnvGuard(trackedFiles, examplePath = '.env.example') {
  /** @type {string} */
  let text;
  try {
    text = readFileSync(examplePath, 'utf8');
  } catch {
    return ['GATE-ENV .env.example is missing'];
  }
  return [...checkEnvExample(text), ...checkTrackedFiles(trackedFiles)];
}
