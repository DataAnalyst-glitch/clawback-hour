// `npm run judge-demo` (judge-board R6): offline, no keys. Runs a fixed set of existing tests with
// Vitest and prints a scorecard. It prints nothing else: no test names, no pasted text.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CHECKS, listTestFiles, resolveFiles } from './judge-checks.mjs';
import { formatScorecard } from './judge-scorecard.mjs';

/** @typedef {{ name: string, passed: boolean, tests: number }} CheckResult */

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * @param {unknown} report
 * @param {string} key
 * @returns {number}
 */
function count(report, key) {
  if (typeof report !== 'object' || report === null) return 0;
  const value = /** @type {Record<string, unknown>} */ (report)[key];
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
}

/**
 * @param {string} name
 * @param {readonly string[]} files
 * @returns {CheckResult}
 */
function runVitest(name, files) {
  const vitest = join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');
  if (!existsSync(vitest)) return { name, passed: false, tests: 0 };
  const dir = mkdtempSync(join(tmpdir(), 'judge-demo-'));
  const outputFile = join(dir, 'report.json');
  try {
    const run = spawnSync(
      process.execPath,
      [
        vitest,
        'run',
        '--configLoader',
        'native',
        '--reporter=json',
        `--outputFile=${outputFile}`,
        ...files,
      ],
      { cwd: ROOT, encoding: 'utf8', env: process.env, stdio: ['ignore', 'ignore', 'ignore'] },
    );
    if (run.error !== undefined || !existsSync(outputFile))
      return { name, passed: false, tests: 0 };
    /** @type {unknown} */
    let report;
    try {
      report = JSON.parse(readFileSync(outputFile, 'utf8'));
    } catch {
      return { name, passed: false, tests: 0 }; // An unreadable report is a failed check.
    }
    const total = count(report, 'numTotalTests');
    const failed = count(report, 'numFailedTests');
    const passedCount = count(report, 'numPassedTests');
    return { name, passed: run.status === 0 && failed === 0 && total > 0, tests: passedCount };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** @returns {CheckResult[]} */
function runChecks() {
  const all = listTestFiles(ROOT);
  return CHECKS.map((check) => {
    const files = resolveFiles(check, all);
    // A check with no files fails with "no test files"; it is never skipped.
    if (files.length === 0)
      return { name: `${check.name}: no test files`, passed: false, tests: 0 };
    return runVitest(check.name, files);
  });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const scorecard = formatScorecard(runChecks());
  console.log(scorecard.text);
  process.exitCode = scorecard.allPassed ? 0 : 1;
}
