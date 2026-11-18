// CI workflow checks (foundation R5.1 to R5.6, R18.6). Text and regex checks only; no YAML parser.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

const lines = (text: string): string[] => text.split(/\r?\n/);
const code = (text: string): string[] => lines(text).filter((l) => !/^\s*#/.test(l));

function indexOfLine(text: string, pattern: RegExp): number {
  return code(text).findIndex((l) => pattern.test(l));
}

/** Lines under a top-level key until the next top-level key. */
function topBlock(text: string, key: string): string[] {
  const all = code(text);
  const start = all.findIndex((l) => new RegExp(`^${key}:`).test(l));
  if (start < 0) return [];
  const rest = all.slice(start + 1);
  const end = rest.findIndex((l) => /^\S/.test(l));
  return [all[start] ?? '', ...(end < 0 ? rest : rest.slice(0, end))];
}

describe('CI workflow: trigger and runner (R5.1)', () => {
  // D122 (18 Nov 2026): every pull request targets dev, and production merges go from dev into main.
  test('foundation R5.1: runs on pull_request to main and dev', () => {
    const on = topBlock(ci, 'on').join('\n');
    expect(on).toMatch(/pull_request:/);
    expect(on).toMatch(/branches:\s*\[\s*main\s*,\s*dev\s*\]/);
  });

  test('foundation R5.1: runs npm ci and npm run check:ci on ubuntu-latest with Node 24', () => {
    expect(ci).toMatch(/npm ci\b/);
    expect(ci).toMatch(/npm run check:ci\b/);
    expect(ci).toMatch(/runs-on:\s*ubuntu-latest/);
    expect(ci).toMatch(/node-version:\s*['"]?24['"]?\s*$/m);
  });

  test('foundation R5.1: the job id is ci', () => {
    const jobs = topBlock(ci, 'jobs');
    expect(jobs.some((l) => /^ {2}ci:\s*$/.test(l))).toBe(true);
  });
});

describe('CI workflow: least privilege (R5.2)', () => {
  test('foundation R5.2: only contents: read is requested', () => {
    const perms = topBlock(ci, 'permissions');
    expect(perms.length).toBeGreaterThan(0);
    const entries = perms.slice(1).filter((l) => l.trim() !== '');
    expect(entries.map((l) => l.trim())).toEqual(['contents: read']);
    expect(ci).not.toMatch(/:\s*write\b/);
  });

  test('foundation R5.2: no pull_request_target and no secrets', () => {
    const body = code(ci).join('\n');
    expect(body).not.toMatch(/pull_request_target/);
    expect(body).not.toMatch(/secrets\./);
  });

  test('foundation R5.2: every non-local action is pinned to a 40-hex commit SHA', () => {
    const uses = code(ci)
      .map((l) => /^\s*-?\s*uses:\s*(\S+)/.exec(l)?.[1])
      .filter((u): u is string => u !== undefined && !u.startsWith('./'));
    expect(uses.length).toBeGreaterThan(0);
    for (const u of uses) expect(u).toMatch(/@[0-9a-f]{40}$/);
  });
});

describe('CI workflow: runs and limits (R5.3)', () => {
  test('foundation R5.3: superseded runs are cancelled and the job times out at 25 minutes', () => {
    const conc = topBlock(ci, 'concurrency').join('\n');
    expect(conc).toMatch(/cancel-in-progress:\s*true/);
    expect(ci).toMatch(/timeout-minutes:\s*25\b/);
  });
});

describe('CI workflow: order of steps (R5.4)', () => {
  test('foundation R5.4: Playwright Chromium with deps is installed before check:ci', () => {
    const install = indexOfLine(ci, /playwright install --with-deps chromium/);
    const check = indexOfLine(ci, /npm run check:ci\b/);
    expect(install).toBeGreaterThanOrEqual(0);
    expect(check).toBeGreaterThanOrEqual(0);
    expect(install).toBeLessThan(check);
  });
});

describe('CI workflow: failure artifacts (R5.5)', () => {
  test('foundation R5.5: a failure-only upload keeps the reports for 7 days', () => {
    const all = code(ci);
    const up = all.findIndex((l) => /uses:\s*actions\/upload-artifact@/.test(l));
    expect(up).toBeGreaterThanOrEqual(0);
    // The step starts at the nearest "- " line at or before the uses line and ends at the next step.
    let start = up;
    while (start > 0 && !/^\s*-\s/.test(all[start] ?? '')) start -= 1;
    const after = all.slice(up + 1).findIndex((l) => /^\s*-\s/.test(l));
    const step = all.slice(start, after < 0 ? undefined : up + 1 + after).join('\n');
    expect(step).toMatch(/if:\s*\$?\{?\{?\s*failure\(\)/);
    expect(step).toContain('playwright-report/');
    expect(step).toContain('test-results/');
    expect(step).toContain('.lighthouseci/');
    expect(step).toMatch(/retention-days:\s*7\b/);
  });
});

describe('CI workflow: commit check (R18.6)', () => {
  test('foundation R18.6: commits and the PR title go through check-commit-message.mjs', () => {
    expect(ci).toMatch(/check-commit-message\.mjs/);
    expect(ci).toMatch(/--range\b/);
    expect(ci).toMatch(/--title\b/);
  });

  test('foundation R18.6: the PR title reaches the shell only through an env entry', () => {
    const all = code(ci);
    const titleEnv = /^\s*PR_TITLE:\s*\$\{\{\s*github\.event\.pull_request\.title\s*\}\}/;
    expect(all.some((l) => titleEnv.test(l))).toBe(true);
    expect(all.some((l) => /--title\s+"\$PR_TITLE"/.test(l))).toBe(true);
    const direct = all.filter(
      (l) => l.includes('github.event.pull_request.title') && !/^\s*PR_TITLE:/.test(l),
    );
    expect(direct).toEqual([]);
  });
});

describe('README badge (R5.6)', () => {
  test('foundation R5.6: README shows a CI status badge image', () => {
    expect(readme).toMatch(/!\[[^\]]*\]\([^)]*actions\/workflows\/ci\.yml\/badge\.svg[^)]*\)/);
  });
});
