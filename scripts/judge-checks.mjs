// The fixed checks of `npm run judge-demo` and the file matching (judge-board R6.1, R6.2, R6.4).
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** @typedef {{ name: string, patterns: readonly string[] }} Check */

/** @type {readonly Check[]} */
export const CHECKS = [
  {
    name: 'Masking (hide OTPs and card numbers)',
    patterns: ['packages/core/src/mask-sensitive*.test.ts'],
  },
  {
    name: 'Seal and chain (a changed case fails)',
    patterns: [
      'packages/core/src/append-event*.test.ts',
      'packages/core/src/verify-chain*.test.ts',
      'packages/core/src/head-hash*.test.ts',
    ],
  },
  {
    name: 'Pack validation (sources and shape)',
    patterns: ['packages/packs/src/validate-pack*.test.ts', 'packages/packs/src/registry*.test.ts'],
  },
  {
    name: 'Judge Lab presets (hostile pastes)',
    patterns: ['apps/web/src/judge/lab-presets*.test.ts'],
  },
  {
    name: 'Tamper demo (copy fails, original passes)',
    patterns: [
      'apps/web/src/case/tamper-copy*.test.ts',
      'apps/web/src/judge/tamper-sample*.test.ts',
    ],
  },
];

/**
 * `*` matches any run of characters except `/`; everything else is literal.
 * @param {string} pattern
 * @param {string} file
 * @returns {boolean}
 */
function matches(pattern, file) {
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('[^/]*');
  return new RegExp(`^${source}$`).test(file);
}

/**
 * @param {Check} check
 * @param {readonly string[]} files
 * @returns {string[]} matching files, in input order, each once
 */
export function resolveFiles(check, files) {
  /** @type {string[]} */
  const out = [];
  for (const file of files) {
    if (check.patterns.some((p) => matches(p, file)) && !out.includes(file)) out.push(file);
  }
  return out;
}

/**
 * Lists test files in the directories named by the check patterns (not recursive).
 * @param {string} root repo root
 * @returns {string[]} repo-relative posix paths, sorted
 */
export function listTestFiles(root) {
  const dirs = new Set(
    CHECKS.flatMap((c) => c.patterns.map((p) => p.slice(0, p.lastIndexOf('/')))),
  );
  /** @type {string[]} */
  const out = [];
  for (const dir of dirs) {
    const abs = join(root, ...dir.split('/'));
    if (!existsSync(abs)) continue;
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      if (entry.isFile() && /\.test\.tsx?$/.test(entry.name)) out.push(`${dir}/${entry.name}`);
    }
  }
  return out.sort();
}
