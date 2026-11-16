// Judge scorecard text (judge-board R6.3, R6.4, R6.5). Pure: no I/O, the input is never changed.

/** @typedef {{ name: string, passed: boolean, tests: number }} CheckResult */

const TITLE = 'Judge scorecard (offline, no keys)';

/**
 * @param {CheckResult} result
 * @returns {boolean} true only for a passed check that ran at least one test
 */
function isTreat(result) {
  return result.passed && Number.isInteger(result.tests) && result.tests > 0;
}

/**
 * @param {CheckResult} result
 * @returns {string}
 */
function formatLine(result) {
  const count = Number.isInteger(result.tests) && result.tests >= 0 ? result.tests : 0;
  const word = count === 1 ? 'test' : 'tests';
  const label = isTreat(result) ? 'Treat (passed)' : 'Trick (failed)';
  return `${label}: ${result.name} (${String(count)} ${word})`;
}

/**
 * @param {readonly CheckResult[]} results
 * @returns {{ text: string, allPassed: boolean }}
 */
export function formatScorecard(results) {
  const treats = results.filter(isTreat).length;
  const lines = [
    TITLE,
    ...results.map(formatLine),
    `${String(treats)} of ${String(results.length)} checks passed.`,
  ];
  return { text: lines.join('\n'), allPassed: results.length > 0 && treats === results.length };
}
