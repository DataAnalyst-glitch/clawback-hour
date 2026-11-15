// Setup command (foundation R19.1 to R19.3, D91a). Usage: node scripts/setup.mjs [--e2e]
// Steps: node-version, install (npm ci), seed (npm run seed:demo) and, only with --e2e, browser.
// It reuses runStages from the Gate Runner. It never creates, reads, prints or copies any local
// secret file: demo mode needs no keys. Safe to run again; the seed writes only demo/cases/.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { argv, env, stdout, versions } from 'node:process';
import { pathToFileURL } from 'node:url';
import { realSpawn, resolveCommand, runStages } from './check.mjs';

/** @typedef {import('./check.mjs').Stage} Stage */
/** @typedef {import('./check.mjs').RunnerIo} RunnerIo */
/** @typedef {{ node: string, npm: string }} Engines */
/** @typedef {{ node: string, npm: string | null }} Found */

const RANGE = /^>=(\d+) <(\d+)$/;
const MAJOR = /^v?(\d+)(?:\.|$)/;

/**
 * True when the major version is inside an engines range written as ">=N <M".
 * Any other range format, or an unreadable version, gives false.
 * @param {string} version
 * @param {string} range
 * @returns {boolean}
 */
export function satisfiesEngines(version, range) {
  const r = RANGE.exec(range);
  const m = MAJOR.exec(version);
  if (r === null || m === null) return false;
  const major = Number(m[1]);
  return major >= Number(r[1]) && major < Number(r[2]);
}

/**
 * The npm version: from the `npm_config_user_agent` text when present, otherwise from `npm --version`
 * through `capture` (an injectable runner that never uses a shell). Null when neither gives a version.
 * @param {string | undefined} userAgent
 * @param {(run: readonly string[]) => string | null} capture runs a command, returns its stdout or null
 * @returns {string | null}
 */
export function detectNpmVersion(userAgent, capture) {
  const fromAgent = /(?:^|\s)npm\/(\d+\.\d+\.\d+)/.exec(userAgent ?? '');
  if (fromAgent?.[1] !== undefined) return fromAgent[1];
  const out = capture(['npm', '--version']);
  return out === null ? null : (/^\s*(\d+\.\d+\.\d+)/.exec(out)?.[1] ?? null);
}

/**
 * Real runner for `detectNpmVersion`: no shell, output captured, any failure gives null.
 * @param {readonly string[]} run
 * @returns {string | null}
 */
function realCapture(run) {
  const [cmd, ...args] = resolveCommand(run);
  if (cmd === undefined) return null;
  try {
    const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 20_000, windowsHide: true });
    return r.status === 0 ? r.stdout : null;
  } catch {
    return null;
  }
}

/**
 * @param {boolean} e2e
 * @returns {Stage[]}
 */
export function setupStages(e2e) {
  /** @type {Stage[]} */
  const stages = [
    // Checked in this process, never spawned; `run` only describes the step.
    { id: 'node-version', run: ['node', '--version'], group: 'setup' },
    { id: 'install', run: ['npm', 'ci'], group: 'setup' },
    { id: 'seed', run: ['npm', 'run', 'seed:demo'], group: 'setup' },
  ];
  if (e2e) {
    stages.push({
      id: 'browser',
      run: ['npm', 'exec', '--', 'playwright', 'install', 'chromium'],
      group: 'setup',
    });
  }
  return stages;
}

/**
 * @param {string} id
 * @param {Engines} engines
 * @returns {string} one plain next action
 */
function nextAction(id, engines) {
  switch (id) {
    case 'node-version':
      return `install Node ${engines.node} and npm ${engines.npm}, then run npm run setup again.`;
    case 'install':
      return 'check your internet connection, then run npm run setup again.';
    case 'seed':
      return 'run npm run seed:demo to see what went wrong, then run npm run setup again.';
    case 'browser':
      return 'check your internet connection, then run npm run setup -- --e2e again.';
    default:
      return 'run npm run setup again.';
  }
}

/**
 * @typedef {object} SetupOptions
 * @property {boolean} e2e
 * @property {Engines} engines
 * @property {Found} found versions found on this machine
 * @property {RunnerIo} io
 */

/**
 * @param {SetupOptions} options
 * @returns {Promise<number>} exit code
 */
export async function runSetup({ e2e, engines, found, io }) {
  io.log('Demo mode needs no keys.');
  const enginesOk =
    satisfiesEngines(found.node, engines.node) &&
    found.npm !== null &&
    satisfiesEngines(found.npm, engines.npm);
  const { exitCode, results } = await runStages(setupStages(e2e), {
    now: io.now,
    log: io.log,
    spawn: (stage) =>
      stage.id === 'node-version' ? Promise.resolve(enginesOk ? 0 : 1) : io.spawn(stage),
  });
  if (exitCode !== 0) {
    io.log(`Next: ${nextAction(results.at(-1)?.id ?? '', engines)}`);
    return exitCode;
  }
  io.log('Run the app: npm run dev');
  io.log('Check the code: npm run check');
  return 0;
}

/**
 * @param {string} path
 * @returns {Engines}
 */
function readEngines(path) {
  /** @type {unknown} */
  const pkg = JSON.parse(readFileSync(path, 'utf8'));
  if (typeof pkg === 'object' && pkg !== null && 'engines' in pkg) {
    const e = pkg.engines;
    if (
      typeof e === 'object' &&
      e !== null &&
      'node' in e &&
      'npm' in e &&
      typeof e.node === 'string' &&
      typeof e.npm === 'string'
    ) {
      return { node: e.node, npm: e.npm };
    }
  }
  throw new Error('GATE-SETUP: package.json has no engines');
}

/** @returns {Promise<number>} exit code */
async function main() {
  /** @type {Engines} */
  let engines;
  try {
    engines = readEngines('package.json');
  } catch {
    stdout.write('GATE-SETUP: cannot read the engines in package.json.\n');
    stdout.write('Next: run this from the repository folder.\n');
    return 1;
  }
  return runSetup({
    e2e: argv.includes('--e2e'),
    engines,
    found: {
      node: versions.node,
      npm: detectNpmVersion(env['npm_config_user_agent'], realCapture),
    },
    io: {
      spawn: realSpawn,
      log: (line) => stdout.write(`${line}\n`),
      now: () => performance.now(),
    },
  });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
