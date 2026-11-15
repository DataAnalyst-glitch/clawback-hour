// Gate Runner (foundation R4.1 to R4.7). Usage: node scripts/check.mjs [check|check:ci]
// Runs stages in order with spawn (no shell), prints `PASS|FAIL <id> <ms>`, stops at the first failure.
import { spawn as nodeSpawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { stagesFor } from './check-stages.mjs';

/** @typedef {{ id: string, run: readonly string[], group: string }} Stage */
/** @typedef {{ spawn: (stage: Stage) => Promise<number>, log: (line: string) => void, now: () => number }} RunnerIo */

/**
 * @param {readonly Stage[]} stages
 * @param {RunnerIo} io
 * @returns {Promise<{ exitCode: number, results: { id: string, ok: boolean, ms: number }[] }>}
 */
export async function runStages(stages, io) {
  /** @type {{ id: string, ok: boolean, ms: number }[]} */
  const results = [];
  for (const stage of stages) {
    const start = io.now();
    /** @type {number} */
    let code;
    try {
      code = await io.spawn(stage);
    } catch {
      code = 1; // The process could not start: the stage FAILs and the run stops.
    }
    const ms = Math.round(io.now() - start);
    const ok = code === 0;
    results.push({ id: stage.id, ok, ms });
    io.log(`${ok ? 'PASS' : 'FAIL'} ${stage.id} ${String(ms)}`);
    if (!ok) return { exitCode: 1, results };
  }
  return { exitCode: 0, results };
}

/** @returns {string[]} how to start npm without a shell */
function npmCommand() {
  const fromNpm = process.env['npm_execpath'];
  if (fromNpm !== undefined && fromNpm.endsWith('.js')) return [process.execPath, fromNpm];
  const nodeDir = dirname(process.execPath);
  for (const cli of [
    join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    join(nodeDir, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
  ]) {
    if (existsSync(cli)) return [process.execPath, cli];
  }
  return ['npm'];
}

/**
 * @param {readonly string[]} run
 * @returns {string[]}
 */
export function resolveCommand(run) {
  const [head, ...rest] = run;
  if (head === 'npm') return [...npmCommand(), ...rest];
  if (head === 'node') return [process.execPath, ...rest];
  return [...run];
}

/**
 * @param {Stage} stage
 * @returns {Promise<number>}
 */
export function realSpawn(stage) {
  const [cmd, ...args] = resolveCommand(stage.run);
  return new Promise((resolve, reject) => {
    if (cmd === undefined) {
      reject(new Error('GATE-USAGE: empty command'));
      return;
    }
    const child = nodeSpawn(cmd, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code) => {
      resolve(code ?? 1);
    });
  });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = process.argv[2] ?? 'check';
  const { exitCode } = await runStages(stagesFor(target), {
    spawn: realSpawn,
    log: (line) => process.stdout.write(`${line}\n`),
    now: () => performance.now(),
  });
  process.exitCode = exitCode;
}
