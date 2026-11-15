// Gate registry for `npm run check:ci` (foundation R4.3, R4.5, R4.6).
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { runStages } from './check.mjs';
import { STAGES, stagesFor } from './check-stages.mjs';

const CI_IDS = ['build', 'budgets', 'e2e', 'lhci'];

const ids = (stages: readonly { id: string }[]): string[] => stages.map((s) => s.id);

function rootScript(name: string): string | undefined {
  const raw: unknown = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  );
  if (typeof raw !== 'object' || raw === null || !('scripts' in raw)) return undefined;
  const scripts = raw.scripts;
  if (typeof scripts !== 'object' || scripts === null || !(name in scripts)) return undefined;
  const value = (scripts as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : undefined;
}

describe('check:ci registry', () => {
  test('foundation R4.3: check:ci runs every check stage first, then build, budgets, e2e, lhci', () => {
    const all = stagesFor('check:ci');
    const ciIds = ids(all.filter((s) => s.group === 'ci'));
    expect(ciIds).toEqual(CI_IDS);
    const firstCi = all.findIndex((s) => s.group === 'ci');
    expect(all.slice(firstCi).every((s) => s.group === 'ci')).toBe(true);
    expect(ids(all.slice(0, firstCi))).toEqual(ids(stagesFor('check')));
  });

  test('foundation R4.3: check keeps its stages and contains no ci stage', () => {
    const checkIds = ids(stagesFor('check'));
    expect(checkIds).toEqual(['format', 'lint', 'typecheck', 'hygiene', 'unit']);
    for (const id of CI_IDS) expect(checkIds).not.toContain(id);
  });

  test('foundation R4.3: stage ids are unique and each group is check or ci', () => {
    const all = ids(STAGES);
    expect(new Set(all).size).toBe(all.length);
    for (const s of STAGES) expect(['check', 'ci']).toContain(s.group);
  });

  test('foundation R4.6: the ci stages call the npm scripts build, budgets, e2e and lhci', () => {
    const ci = STAGES.filter((s) => s.group === 'ci');
    expect(ci.map((s) => [...s.run])).toEqual([
      ['npm', 'run', 'build'],
      ['npm', 'run', 'budgets'],
      ['npm', 'run', 'e2e'],
      ['npm', 'run', 'lhci'],
    ]);
  });

  test('foundation R4.6: the root scripts run the gate runner for check and check:ci', () => {
    expect(rootScript('check:ci')).toBe('node scripts/check.mjs check:ci');
    expect(rootScript('check')).toBe('node scripts/check.mjs check');
  });

  test('foundation R4.4: an unknown target throws a GATE-USAGE error', () => {
    expect(() => stagesFor('nope')).toThrow(Error);
    expect(() => stagesFor('nope')).toThrow(/GATE-USAGE/);
  });
});

describe('check:ci ordering', () => {
  test('foundation R4.3: stages that run are the prefix up to the first failure, so ci never runs after a check failure', async () => {
    const stages = stagesFor('check:ci');
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.boolean(), { minLength: stages.length, maxLength: stages.length }),
        async (passes) => {
          const passById = new Map(stages.map((s, i) => [s.id, passes[i] === true]));
          const ran: string[] = [];
          const result = await runStages(stages, {
            spawn: (stage) => {
              ran.push(stage.id);
              return Promise.resolve(passById.get(stage.id) === true ? 0 : 1);
            },
            log: () => undefined,
            now: () => 0,
          });
          const firstFail = stages.findIndex((s) => passById.get(s.id) !== true);
          const expected = firstFail === -1 ? stages : stages.slice(0, firstFail + 1);
          expect(ran).toEqual(ids(expected));
          expect(result.exitCode !== 0).toBe(firstFail !== -1);

          const ranStages = stages.filter((s) => ran.includes(s.id));
          const anyCheckFailed = ranStages.some(
            (s) => s.group === 'check' && passById.get(s.id) !== true,
          );
          if (anyCheckFailed) expect(ranStages.some((s) => s.group === 'ci')).toBe(false);
          if (ranStages.some((s) => s.group === 'ci')) {
            const checks = stages.filter((s) => s.group === 'check');
            expect(checks.every((s) => ran.includes(s.id) && passById.get(s.id) === true)).toBe(
              true,
            );
          }
        },
      ),
      fcConfig(),
    );
  });
});
