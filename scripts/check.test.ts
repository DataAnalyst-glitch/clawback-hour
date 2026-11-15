import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { runStages } from './check.mjs';
import { STAGES, stagesFor } from './check-stages.mjs';

interface FakeStage {
  id: string;
  run: string[];
  group: string;
}

const stageList = fc.array(fc.boolean(), { minLength: 0, maxLength: 12 }).map((passes) =>
  passes.map((pass, i) => ({
    stage: { id: `s${String(i)}`, run: ['node', `s${String(i)}.mjs`], group: 'check' },
    pass,
  })),
);

async function runFake(plan: { stage: FakeStage; pass: boolean }[]) {
  const ran: string[] = [];
  const lines: string[] = [];
  const byId = new Map(plan.map((p) => [p.stage.id, p.pass]));
  let t = 0;
  const result = await runStages(
    plan.map((p) => p.stage),
    {
      spawn: (stage) => {
        ran.push(stage.id);
        return Promise.resolve(byId.get(stage.id) === true ? 0 : 1);
      },
      log: (line) => lines.push(line),
      now: () => (t += 5),
    },
  );
  return { ran, lines, result };
}

describe('gate runner', () => {
  test('foundation R4.1: for any stage results, the runner stops at the first failure', async () => {
    await fc.assert(
      fc.asyncProperty(stageList, async (plan) => {
        const { ran } = await runFake(plan);
        const firstFail = plan.findIndex((p) => !p.pass);
        const expected = firstFail === -1 ? plan : plan.slice(0, firstFail + 1);
        expect(ran).toEqual(expected.map((p) => p.stage.id));
      }),
      fcConfig(),
    );
  });

  test('foundation R4.5: exit code is non-zero if and only if a stage failed', async () => {
    await fc.assert(
      fc.asyncProperty(stageList, async (plan) => {
        const { result } = await runFake(plan);
        const anyFail = plan.some((p) => !p.pass);
        expect(result.exitCode !== 0).toBe(anyFail);
      }),
      fcConfig(),
    );
  });

  test('foundation R4.5: one PASS or FAIL line per stage that ran, with id and ms', async () => {
    await fc.assert(
      fc.asyncProperty(stageList, async (plan) => {
        const { ran, lines } = await runFake(plan);
        expect(lines).toHaveLength(ran.length);
        lines.forEach((line, i) => {
          const pass = plan[i]?.pass === true;
          expect(line).toBe(`${pass ? 'PASS' : 'FAIL'} ${ran[i] ?? ''} 5`);
        });
      }),
      fcConfig(),
    );
  });

  test('foundation R4.7: a spawn error counts as a failure and stops the run', async () => {
    const lines: string[] = [];
    const ran: string[] = [];
    const result = await runStages(
      [
        { id: 'a', run: ['node', 'a'], group: 'check' },
        { id: 'b', run: ['node', 'b'], group: 'check' },
      ],
      {
        spawn: (stage) => {
          ran.push(stage.id);
          return Promise.reject(new Error('ENOENT'));
        },
        log: (l) => lines.push(l),
        now: () => 0,
      },
    );
    expect(ran).toEqual(['a']);
    expect(result.exitCode).toBe(1);
    expect(lines).toEqual(['FAIL a 0']);
  });

  test('foundation R4.1: check runs format, lint, typecheck, hygiene, unit in that order', () => {
    expect(stagesFor('check').map((s) => s.id)).toEqual([
      'format',
      'lint',
      'typecheck',
      'hygiene',
      'unit',
    ]);
  });

  test('foundation R4.4: every stage comes from the one registry and ids are unique', () => {
    const ids = STAGES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of stagesFor('check')) expect(STAGES).toContain(s);
  });

  test('foundation R4.2: check stages need no network, browser or build output', () => {
    const text = JSON.stringify(stagesFor('check'));
    for (const word of ['build', 'e2e', 'playwright', 'lhci', 'budgets', 'size']) {
      expect(text).not.toContain(word);
    }
  });
});
