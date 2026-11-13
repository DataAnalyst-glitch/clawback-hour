// Model-based test P19 (foundation R11.1, R11.2): random command sequences run against the real
// applyAction and against a separate reference model (modelStep from test/log-fixtures.ts).
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { clone, configArb, emptyModel, modelStep, RANK } from '../../../test/log-fixtures';
import { applyAction } from './apply-action';
import { CLOSE_REASONS, COUNTRIES, FACT_KEYS, type CaseLog, type EventDraft } from './case-event';
import type { CaseState } from './case-state';
import type { MachineConfig } from './machine-config';
import { parseLog } from './parse-log';
import { reduceCase } from './reduce-case';
import { selectHelpline } from './select-helpline';
import { verifyChain } from './verify-chain';

interface Model {
  readonly config: MachineConfig;
  state: CaseState;
  nextId: number;
  lastDraft: EventDraft | null;
  prevRank: number;
  prevDeadlines: Record<string, number>;
}

interface Real {
  log: CaseLog;
  now: number;
}

type Cmd = fc.Command<Model, Real>;

const comparable = (s: CaseState) => ({
  phase: s.phase,
  completedSteps: s.completedSteps,
  facts: s.facts,
  deadlines: s.deadlines,
  closedReason: s.closedReason,
  eventCount: s.eventCount,
  country: s.country,
  packVersion: s.packVersion,
  openedAt: s.openedAt,
});

/** The checks of R11.2, run after every command. */
function assertInvariants(m: Model, r: Real): void {
  const reduced = reduceCase(r.log, m.config);
  expect(reduced.ok).toBe(true);
  if (!reduced.ok) return;
  const state = reduced.value;
  // P16: the helpline is selectable in every phase.
  expect(selectHelpline(state, m.config)).toEqual(m.config.helpline);
  // No completed step has an unmet prerequisite.
  state.completedSteps.forEach((id, i) => {
    const def = m.config.steps.find((s) => s.id === id);
    expect(def).toBeDefined();
    for (const req of def?.requires ?? []) {
      expect(state.completedSteps.indexOf(req)).toBeGreaterThanOrEqual(0);
      expect(state.completedSteps.indexOf(req)).toBeLessThan(i);
    }
  });
  // No deadline moved backwards.
  for (const [id, before] of Object.entries(m.prevDeadlines)) {
    expect(state.deadlines[id]).toBeGreaterThanOrEqual(before);
  }
  m.prevDeadlines = { ...state.deadlines };
  // The hash chain is valid.
  expect(verifyChain(r.log).ok).toBe(true);
  // The real state equals the model state.
  expect(comparable(state)).toEqual(comparable(m.state));
  // The phase rank did not decrease.
  expect(RANK[state.phase]).toBeGreaterThanOrEqual(m.prevRank);
  m.prevRank = RANK[state.phase];
}

/** Applies a draft to the real log and to the model, and checks that both agree. */
function step(m: Model, r: Real, body: Omit<EventDraft, 'id'>): void {
  const draft = { id: `evt-${String(m.nextId)}`, ...body } as EventDraft;
  r.now += 10;
  const expected = modelStep(m.state, draft, r.now, m.config);
  const before = clone(r.log);
  const result = applyAction(r.log, draft, r.now, m.config);
  if (expected === null) {
    expect(result).toMatchObject({ ok: false, error: { code: 'E-TRANSITION-DENIED' } });
    expect(r.log).toEqual(before);
  } else {
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.length).toBe(before.length + 1);
    r.log = result.value;
    m.state = expected;
    m.nextId += 1;
    m.lastDraft = draft;
  }
  assertInvariants(m, r);
}

class OpenCase implements Cmd {
  constructor(
    private readonly country: (typeof COUNTRIES)[number],
    private readonly packVersion: string,
  ) {}
  check(): boolean {
    return true;
  }
  run(m: Model, r: Real): void {
    step(m, r, {
      type: 'CASE_OPENED',
      payload: { country: this.country, packVersion: this.packVersion },
    });
  }
  toString(): string {
    return `openCase(${this.country}, ${this.packVersion})`;
  }
}

class CompleteReadyStep implements Cmd {
  constructor(private readonly pick: number) {}
  check(m: Readonly<Model>): boolean {
    return this.ready(m).length > 0;
  }
  private ready(m: Readonly<Model>): string[] {
    return m.config.steps
      .filter(
        (s) =>
          !m.state.completedSteps.includes(s.id) &&
          s.requires.every((x) => m.state.completedSteps.includes(x)),
      )
      .map((s) => s.id);
  }
  run(m: Model, r: Real): void {
    const ready = this.ready(m);
    const stepId = ready[this.pick % ready.length] ?? 'ghost.step';
    step(m, r, { type: 'STEP_COMPLETED', payload: { stepId } });
  }
  toString(): string {
    return `completeReadyStep(${String(this.pick)})`;
  }
}

class CompleteAnyStep implements Cmd {
  constructor(private readonly pick: number) {}
  check(): boolean {
    return true;
  }
  run(m: Model, r: Real): void {
    const ids = [...m.config.steps.map((s) => s.id), 'ghost.step'];
    const stepId = ids[this.pick % ids.length] ?? 'ghost.step';
    step(m, r, { type: 'STEP_COMPLETED', payload: { stepId } });
  }
  toString(): string {
    return `completeAnyStep(${String(this.pick)})`;
  }
}

class ConfirmFact implements Cmd {
  constructor(
    private readonly keyIndex: number,
    private readonly value: string,
  ) {}
  check(): boolean {
    return true;
  }
  run(m: Model, r: Real): void {
    const key = FACT_KEYS[this.keyIndex % FACT_KEYS.length] ?? 'utr';
    step(m, r, { type: 'FACT_CONFIRMED', payload: { key, value: this.value } });
  }
  toString(): string {
    return `confirmFact(${String(this.keyIndex)}, ${this.value})`;
  }
}

class SetDeadline implements Cmd {
  constructor(
    private readonly index: number,
    private readonly delta: number,
    private readonly forward: boolean,
  ) {}
  check(): boolean {
    return true;
  }
  run(m: Model, r: Real): void {
    const deadlineId = `dl.${String(this.index % 3)}`;
    const current = m.state.deadlines[deadlineId];
    const dueAt = this.forward
      ? (current ?? 0) + this.delta
      : Math.max(0, (current ?? 5) - 1 - this.delta);
    step(m, r, { type: 'DEADLINE_SET', payload: { deadlineId, dueAt } });
  }
  toString(): string {
    return `setDeadline(${String(this.index)}, ${String(this.delta)}, ${this.forward ? 'forward' : 'backward'})`;
  }
}

class StartTracking implements Cmd {
  check(): boolean {
    return true;
  }
  run(m: Model, r: Real): void {
    step(m, r, { type: 'TRACKING_STARTED', payload: {} });
  }
  toString(): string {
    return 'startTracking()';
  }
}

class CloseCase implements Cmd {
  constructor(private readonly reason: (typeof CLOSE_REASONS)[number]) {}
  check(): boolean {
    return true;
  }
  run(m: Model, r: Real): void {
    step(m, r, { type: 'CASE_CLOSED', payload: { reason: this.reason } });
  }
  toString(): string {
    return `closeCase(${this.reason})`;
  }
}

class DuplicateTap implements Cmd {
  check(m: Readonly<Model>): boolean {
    return m.lastDraft !== null;
  }
  run(m: Model, r: Real): void {
    if (m.lastDraft === null) return;
    const before = clone(r.log);
    r.now += 10;
    const result = applyAction(r.log, m.lastDraft, r.now, m.config);
    expect(result.ok).toBe(true);
    if (result.ok) r.log = result.value;
    expect(r.log).toEqual(before);
    assertInvariants(m, r);
  }
  toString(): string {
    return 'duplicateTap()';
  }
}

class ExportImport implements Cmd {
  check(): boolean {
    return true;
  }
  run(m: Model, r: Real): void {
    const parsed = parseLog(JSON.parse(JSON.stringify(r.log)) as unknown);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value).toEqual(r.log);
    r.log = parsed.value;
    assertInvariants(m, r);
  }
  toString(): string {
    return 'exportThenImport()';
  }
}

const commandArbs: fc.Arbitrary<Cmd>[] = [
  fc
    .tuple(fc.constantFrom(...COUNTRIES), fc.constantFrom('demo-1', 'demo-2'))
    .map(([c, v]): Cmd => new OpenCase(c, v)),
  fc.nat().map((n): Cmd => new CompleteReadyStep(n)),
  fc.nat().map((n): Cmd => new CompleteAnyStep(n)),
  fc
    .tuple(fc.nat(), fc.stringMatching(/^DEMO-[A-Z0-9]{1,12}$/))
    .map(([k, v]): Cmd => new ConfirmFact(k, v)),
  fc
    .tuple(fc.nat(), fc.integer({ min: 0, max: 100_000 }))
    .map(([i, d]): Cmd => new SetDeadline(i, d, true)),
  fc
    .tuple(fc.nat(), fc.integer({ min: 0, max: 100_000 }))
    .map(([i, d]): Cmd => new SetDeadline(i, d, false)),
  fc.constant<Cmd>(new StartTracking()),
  fc.constantFrom(...CLOSE_REASONS).map((reason): Cmd => new CloseCase(reason)),
  fc.constant<Cmd>(new DuplicateTap()),
  fc.constant<Cmd>(new ExportImport()),
];

describe('case machine: model-based run (P19, R11.1, R11.2)', () => {
  test('foundation R11.2: random command sequences keep the real machine equal to the reference model', () => {
    fc.assert(
      fc.property(configArb, fc.commands(commandArbs, { maxCommands: 30 }), (config, cmds) => {
        const setup = (): { model: Model; real: Real } => ({
          model: {
            config,
            state: emptyModel(),
            nextId: 0,
            lastDraft: null,
            prevRank: 0,
            prevDeadlines: {},
          },
          real: { log: [], now: 1_000 },
        });
        fc.modelRun(setup, cmds);
      }),
      fcConfig(),
    );
  });

  test('foundation R11.1: a fixed sequence of every command kind runs to a closed case', () => {
    const config: MachineConfig = {
      steps: [
        { id: 'step.0', critical: true, requires: [] },
        { id: 'step.1', critical: false, requires: ['step.0'] },
      ],
      helpline: {
        label: 'Demo helpline',
        number: '0000',
        sourceUrl: 'https://example.org/demo',
        asOf: '2026-11-13',
      },
    };
    const cmds: Cmd[] = [
      new CompleteAnyStep(0),
      new OpenCase('IN', 'demo-1'),
      new CompleteAnyStep(1),
      new CompleteReadyStep(0),
      new DuplicateTap(),
      new ConfirmFact(0, 'DEMO-1'),
      new SetDeadline(0, 50, true),
      new SetDeadline(0, 1, false),
      new ExportImport(),
      new StartTracking(),
      new CompleteReadyStep(0),
      new CloseCase('resolved'),
      new StartTracking(),
    ];
    const model: Model = {
      config,
      state: emptyModel(),
      nextId: 0,
      lastDraft: null,
      prevRank: 0,
      prevDeadlines: {},
    };
    const real: Real = { log: [], now: 1_000 };
    for (const c of cmds) if (c.check(model)) c.run(model, real);
    expect(model.state.phase).toBe('CLOSED');
    expect(reduceCase(real.log, config)).toMatchObject({ ok: true, value: { phase: 'CLOSED' } });
  });
});
