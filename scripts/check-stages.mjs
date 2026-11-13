// The one ordered stage registry for `npm run check` and `npm run check:ci` (foundation R4.1, R4.4).
// Later specs add stages here (secret scan, audit, locale parity, copy lint, trace); the runner is unchanged.

/**
 * @typedef {object} Stage
 * @property {string} id
 * @property {readonly string[]} run command and arguments; `npm` and `node` are resolved by the runner
 * @property {'check' | 'ci'} group
 */

/** @type {readonly Stage[]} */
export const STAGES = Object.freeze([
  { id: 'format', run: ['npm', 'run', 'format:check'], group: 'check' },
  { id: 'lint', run: ['npm', 'run', 'lint'], group: 'check' },
  { id: 'typecheck', run: ['npm', 'run', 'typecheck'], group: 'check' },
  { id: 'hygiene', run: ['node', 'scripts/hygiene.mjs'], group: 'check' },
  { id: 'unit', run: ['npm', 'run', 'test'], group: 'check' },
  { id: 'build', run: ['npm', 'run', 'build'], group: 'ci' },
  { id: 'budgets', run: ['npm', 'run', 'budgets'], group: 'ci' },
  { id: 'e2e', run: ['npm', 'run', 'e2e'], group: 'ci' },
  { id: 'lhci', run: ['npm', 'run', 'lhci'], group: 'ci' },
]);

/**
 * Stages for a target, in registry order. `check:ci` runs every `check` stage first.
 * @param {string} target
 * @returns {Stage[]}
 */
export function stagesFor(target) {
  if (target === 'check') return STAGES.filter((s) => s.group === 'check');
  if (target === 'check:ci') {
    return [
      ...STAGES.filter((s) => s.group === 'check'),
      ...STAGES.filter((s) => s.group === 'ci'),
    ];
  }
  throw new Error(`GATE-USAGE: unknown target "${target}"; use check or check:ci`);
}
