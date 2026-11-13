// Test-only helpers for the core property tests (foundation R11.8).
// Everything here is written from the rules in the spec. Nothing calls appendEvent, verifyChain,
// parseLog, reduceCase, decide or applyAction, so expectations never come from the code under test.
// It may use sha256Hex and canonicalJson, which have their own tests (P1 to P3).
import fc from 'fast-check';
import {
  CLOSE_REASONS,
  COUNTRIES,
  FACT_KEYS,
  GENESIS_HASH,
  type CaseEvent,
  type CaseLog,
  type EventDraft,
  type EventType,
  type FactKey,
} from '../packages/core/src/case-event';
import type { CaseState } from '../packages/core/src/case-state';
import { canonicalJson } from '../packages/core/src/canonical-json';
import type { MachineConfig, StepDef } from '../packages/core/src/machine-config';
import { sha256Hex } from '../packages/core/src/sha256-hex';

// ---------------------------------------------------------------- hashing (R8.3)

type Unsealed = { [K in keyof CaseEvent as K extends 'hash' ? never : K]: CaseEvent[K] };

/** Adds `hash` = sha256Hex("clawback-hour/event/v1\n" + canonicalJson(event without hash)). */
export function seal(fields: Unsealed): CaseEvent {
  const c = canonicalJson(fields);
  if (!c.ok) throw new Error('fixture: event is not canonical JSON');
  return { ...fields, hash: sha256Hex(`clawback-hour/event/v1\n${c.value}`) } as CaseEvent;
}

/** Builds a log by re-hashing, with no validation at all (so it can hold illegal sequences). */
export function forgeLog(
  drafts: readonly EventDraft[],
  times: readonly number[],
  start: CaseLog = [],
): CaseLog {
  const out: CaseEvent[] = [...start];
  drafts.forEach((d, i) => {
    const prev = out[out.length - 1];
    out.push(
      seal({
        v: 1,
        seq: out.length,
        id: d.id,
        at: times[i] ?? 0,
        type: d.type,
        payload: d.payload,
        prevHash: prev === undefined ? GENESIS_HASH : prev.hash,
      }),
    );
  });
  return out;
}

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

/** A deep copy that is safe to mutate in a test. */
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// ---------------------------------------------------------------- draft generators (R8.1, R9.3)

export type DraftBody = Omit<EventDraft, 'id'>;

const slugArb = fc.stringMatching(/^[a-z0-9.-]{1,48}$/);
const factValueArb = fc.stringMatching(/^[A-Za-z0-9 ._-]{1,64}$/);

/** Any draft body that satisfies the payload rules of R8.1 and R9.3. */
export const draftBodyArb: fc.Arbitrary<DraftBody> = fc.oneof(
  fc.record({
    type: fc.constant('CASE_OPENED' as const),
    payload: fc.record({
      country: fc.constantFrom(...COUNTRIES),
      packVersion: fc.stringMatching(/^[A-Za-z0-9.-]{1,32}$/),
    }),
  }),
  fc.record({
    type: fc.constant('STEP_COMPLETED' as const),
    payload: fc.record({ stepId: slugArb }),
  }),
  fc.record({
    type: fc.constant('FACT_CONFIRMED' as const),
    payload: fc.record({ key: fc.constantFrom(...FACT_KEYS), value: factValueArb }),
  }),
  fc.record({
    type: fc.constant('DEADLINE_SET' as const),
    payload: fc.record({ deadlineId: slugArb, dueAt: fc.integer({ min: 0, max: 2 ** 45 }) }),
  }),
  fc.record({ type: fc.constant('TRACKING_STARTED' as const), payload: fc.constant({}) }),
  fc.record({
    type: fc.constant('CASE_CLOSED' as const),
    payload: fc.record({ reason: fc.constantFrom(...CLOSE_REASONS) }),
  }),
);

export const timeArb = fc.integer({ min: 0, max: 2 ** 45 });

export interface DraftRun {
  readonly drafts: readonly EventDraft[];
  readonly times: readonly number[];
}

/** Drafts with unique ids (`evt-0`, `evt-1`, ...) and a time for each. */
export const draftRunArb = (maxLength = 8): fc.Arbitrary<DraftRun> =>
  fc.array(fc.tuple(draftBodyArb, timeArb), { maxLength }).map((rows) => ({
    drafts: rows.map(([b], i) => ({ id: `evt-${String(i)}`, ...b }) as EventDraft),
    times: rows.map(([, t]) => t),
  }));

// ---------------------------------------------------------------- machine configs (R10.11)

/** A valid DAG: step i only requires smaller indexes; step 0 is critical. */
export const configArb: fc.Arbitrary<MachineConfig> = fc
  .integer({ min: 1, max: 6 })
  .chain((n) =>
    fc.tuple(
      fc.array(fc.boolean(), { minLength: n, maxLength: n }),
      fc.array(fc.array(fc.nat(), { maxLength: 3 }), { minLength: n, maxLength: n }),
    ),
  )
  .map(([critical, reqs]): MachineConfig => {
    const steps: StepDef[] = critical.map((c, i) => ({
      id: `step.${String(i)}`,
      critical: i === 0 ? true : c,
      requires: [...new Set(i === 0 ? [] : (reqs[i] ?? []).map((r) => `step.${String(r % i)}`))],
    }));
    return {
      steps,
      helpline: {
        label: 'Demo helpline',
        number: '0000',
        sourceUrl: 'https://example.org/demo',
        asOf: '2026-11-13',
      },
    };
  });

// ---------------------------------------------------------------- reference model (R10.1 to R10.10)

const LIVE: readonly EventType[] = [
  'STEP_COMPLETED',
  'FACT_CONFIRMED',
  'DEADLINE_SET',
  'CASE_CLOSED',
];
const ALLOWED: Record<CaseState['phase'], readonly EventType[]> = {
  NOT_STARTED: ['CASE_OPENED'],
  GOLDEN_HOUR: LIVE,
  BOUND: [...LIVE, 'TRACKING_STARTED'],
  TRACKING: LIVE,
  CLOSED: [],
};

export const RANK: Record<CaseState['phase'], number> = {
  NOT_STARTED: 0,
  GOLDEN_HOUR: 1,
  BOUND: 2,
  TRACKING: 3,
  CLOSED: 4,
};

export function emptyModel(): CaseState {
  return {
    phase: 'NOT_STARTED',
    country: null,
    packVersion: null,
    openedAt: null,
    completedSteps: [],
    facts: {},
    deadlines: {},
    closedReason: null,
    eventCount: 0,
    headHash: GENESIS_HASH,
  };
}

/** One transition of the reference model, or null when the rules deny it. Hash fields are not set. */
export function modelStep(
  s: CaseState,
  d: EventDraft,
  at: number,
  config: MachineConfig,
): CaseState | null {
  if (!ALLOWED[s.phase].includes(d.type)) return null;
  const count = s.eventCount + 1;
  switch (d.type) {
    case 'CASE_OPENED':
      return {
        ...s,
        phase: 'GOLDEN_HOUR',
        country: d.payload.country,
        packVersion: d.payload.packVersion,
        openedAt: at,
        eventCount: count,
      };
    case 'STEP_COMPLETED': {
      const step = config.steps.find((x) => x.id === d.payload.stepId);
      if (step === undefined || s.completedSteps.includes(step.id)) return null;
      if (!step.requires.every((r) => s.completedSteps.includes(r))) return null;
      const completedSteps = [...s.completedSteps, step.id];
      const allCritical = config.steps
        .filter((x) => x.critical)
        .every((x) => completedSteps.includes(x.id));
      const phase = s.phase === 'GOLDEN_HOUR' && allCritical ? 'BOUND' : s.phase;
      return { ...s, completedSteps, phase, eventCount: count };
    }
    case 'FACT_CONFIRMED':
      return { ...s, facts: { ...s.facts, [d.payload.key]: d.payload.value }, eventCount: count };
    case 'DEADLINE_SET': {
      const current = s.deadlines[d.payload.deadlineId];
      if (current !== undefined && d.payload.dueAt < current) return null;
      return {
        ...s,
        deadlines: { ...s.deadlines, [d.payload.deadlineId]: d.payload.dueAt },
        eventCount: count,
      };
    }
    case 'TRACKING_STARTED':
      return { ...s, phase: 'TRACKING', eventCount: count };
    case 'CASE_CLOSED':
      return { ...s, phase: 'CLOSED', closedReason: d.payload.reason, eventCount: count };
  }
}

// ---------------------------------------------------------------- legal action sequences

export interface Seed {
  readonly kind: number;
  readonly a: number;
  readonly b: number;
  readonly dt: number;
  readonly text: string;
}

export const seedArb: fc.Arbitrary<Seed> = fc.record({
  kind: fc.nat(),
  a: fc.nat(),
  b: fc.integer({ min: 0, max: 100_000 }),
  dt: fc.integer({ min: 0, max: 100_000 }),
  text: fc.stringMatching(/^DEMO-[A-Z0-9]{1,20}$/),
});

export interface Built {
  readonly drafts: readonly EventDraft[];
  readonly times: readonly number[];
  /** states[k] is the expected state after k events, including eventCount and headHash. */
  readonly states: readonly CaseState[];
  readonly log: CaseLog;
}

/** Turns seeds into a legal action sequence by asking the reference model what is allowed next. */
export function buildLegal(config: MachineConfig, seeds: readonly Seed[]): Built {
  const drafts: EventDraft[] = [];
  const times: number[] = [];
  const models: CaseState[] = [emptyModel()];
  let t = 1_000;
  for (const seed of seeds) {
    const s = models[models.length - 1] as CaseState;
    if (s.phase === 'CLOSED') break;
    t += seed.dt;
    const id = `evt-${String(drafts.length)}`;
    let draft: EventDraft;
    if (s.phase === 'NOT_STARTED') {
      draft = {
        id,
        type: 'CASE_OPENED',
        payload: { country: COUNTRIES[seed.a % 3] ?? 'IN', packVersion: 'demo-1' },
      };
    } else if (seed.kind % 12 === 0) {
      draft = {
        id,
        type: 'CASE_CLOSED',
        payload: { reason: seed.a % 2 === 0 ? 'resolved' : 'user_closed' },
      };
    } else {
      const options: EventDraft[] = config.steps
        .filter(
          (x) =>
            !s.completedSteps.includes(x.id) &&
            x.requires.every((r) => s.completedSteps.includes(r)),
        )
        .map((x) => ({ id, type: 'STEP_COMPLETED', payload: { stepId: x.id } }));
      const key: FactKey = FACT_KEYS[seed.a % FACT_KEYS.length] ?? 'utr';
      options.push({ id, type: 'FACT_CONFIRMED', payload: { key, value: seed.text } });
      const dl = `dl.${String(seed.a % 3)}`;
      options.push({
        id,
        type: 'DEADLINE_SET',
        payload: { deadlineId: dl, dueAt: (s.deadlines[dl] ?? 0) + seed.b },
      });
      if (s.phase === 'BOUND') options.push({ id, type: 'TRACKING_STARTED', payload: {} });
      draft = options[seed.kind % options.length] as EventDraft;
    }
    const next = modelStep(s, draft, t, config);
    if (next === null) throw new Error('fixture: generated an illegal action');
    drafts.push(draft);
    times.push(t);
    models.push(next);
  }
  const log = forgeLog(drafts, times);
  const states = models.map((m, k) => ({
    ...m,
    eventCount: k,
    headHash: k === 0 ? GENESIS_HASH : (log[k - 1] as CaseEvent).hash,
  }));
  return { drafts, times, states, log };
}

export const builtArb = (maxSeeds = 14): fc.Arbitrary<{ config: MachineConfig; built: Built }> =>
  fc
    .tuple(configArb, fc.array(seedArb, { maxLength: maxSeeds }))
    .map(([config, seeds]) => ({ config, built: buildLegal(config, seeds) }));

/** Drafts the reference model denies in state `s`. There is always at least one. */
export function illegalDrafts(s: CaseState, config: MachineConfig): EventDraft[] {
  const id = 'illegal-1';
  const out: EventDraft[] = [{ id, type: 'STEP_COMPLETED', payload: { stepId: 'ghost.step' } }];
  const open: EventDraft = {
    id,
    type: 'CASE_OPENED',
    payload: { country: 'IN', packVersion: 'demo-1' },
  };
  if (s.phase !== 'NOT_STARTED') out.push(open);
  if (s.phase !== 'BOUND') out.push({ id, type: 'TRACKING_STARTED', payload: {} });
  for (const step of config.steps) {
    if (s.completedSteps.includes(step.id)) {
      out.push({ id, type: 'STEP_COMPLETED', payload: { stepId: step.id } });
    } else if (!step.requires.every((r) => s.completedSteps.includes(r))) {
      out.push({ id, type: 'STEP_COMPLETED', payload: { stepId: step.id } });
    }
  }
  for (const [deadlineId, dueAt] of Object.entries(s.deadlines)) {
    if (dueAt > 0)
      out.push({ id, type: 'DEADLINE_SET', payload: { deadlineId, dueAt: dueAt - 1 } });
  }
  if (s.phase === 'CLOSED')
    out.push({ id, type: 'FACT_CONFIRMED', payload: { key: 'utr', value: 'DEMO-X' } });
  return out.filter((d) => modelStep(s, d, 0, config) === null);
}

/** Unwraps a value the test knows exists; throws a fixture error instead of using !. */
export function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('fixture: expected a value');
  return value;
}
