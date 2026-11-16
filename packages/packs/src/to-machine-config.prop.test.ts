// country-packs toMachineConfig (task 5.1), written before the code. NOT RUN when written: expected RED.
// Signature followed: toMachineConfig(pack): Result<MachineConfig, readonly PackIssue[]>
// (the stub in the repo still returns a bare MachineConfig; the listed signature wins).
// P5 (mapping keeps order and meaning) and P6 (critical steps bind) from the design.
// Registered-pack part of P6 is RED until task 6.1 migrates the data (getPack must return ready packs).
// Assumptions:
//  - Core CASE_OPENED moves a case to a phase where STEP_COMPLETED is allowed (golden hour).
//  - `now` for each action is a fixed increasing number; core only stores it.
//  - Error issues have code 'GATE-PACK', rule 'PACK-META-5', path 'meta.helplineContact'.
import fc from 'fast-check';
import {
  applyAction,
  reduceCase,
  validateMachineConfig,
  type CaseLog,
  type EventDraft,
  type MachineConfig,
} from '@clawback/core';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { cloneJson, releaseReadyPack, validPack } from '../test/pack-fixtures';
import type { CountryCode, Pack } from './pack-types';
import { REGISTRY_FILES, getPack } from './registry';
import { toMachineConfig } from './to-machine-config';

type Json = Record<string, unknown>;

// ---------- generators (reference data built here, not by the code under test) ----------
interface Extra {
  readonly critical: boolean;
  readonly picks: readonly number[];
}
const extraArb: fc.Arbitrary<Extra> = fc.record({
  critical: fc.boolean(),
  picks: fc.array(fc.nat(60), { maxLength: 3 }),
});
const textArb = fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0);
const dateArb = fc
  .record({
    y: fc.integer({ min: 2024, max: 2027 }),
    m: fc.integer({ min: 1, max: 12 }),
    d: fc.integer({ min: 1, max: 28 }),
  })
  .map(({ y, m, d }) => `${String(y)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
const phoneArb = fc.record({
  name: textArb,
  value: textArb,
  path: fc.constantFrom('a', 'b', 'c'),
  asOf: dateArb,
});

function stepSource(): Json {
  return { url: 'https://www.example.org/step', asOf: '2026-11-13' };
}

/** validPack plus extra steps whose `requires` name earlier steps only, and extra phone contacts. */
interface PhoneSpec {
  readonly name: string;
  readonly value: string;
  readonly path: string;
  readonly asOf: string;
}
function buildPack(extras: readonly Extra[], phones: readonly PhoneSpec[], pick: number): Pack {
  const p = cloneJson(validPack()) as unknown as Json;
  const steps = p['steps'] as Json[];
  extras.forEach((e, i) => {
    const earlier = steps.map((s) => s['id'] as string);
    const requires = [...new Set(e.picks.map((n) => earlier[n % earlier.length] as string))];
    steps.push({
      id: `extra-${String(i)}`,
      titleKey: `step.extra-${String(i)}.title`,
      critical: e.critical,
      requires,
      source: stepSource(),
    });
  });
  const contacts = p['contacts'] as Json[];
  const phoneIds = ['helpline-main'];
  phones.forEach((ph, i) => {
    contacts.push({
      id: `phone-${String(i)}`,
      name: ph.name,
      value: ph.value,
      type: 'phone',
      purposeKey: `contact.phone-${String(i)}.purpose`,
      source: { url: `https://www.example.org/${ph.path}`, asOf: ph.asOf },
    });
    phoneIds.push(`phone-${String(i)}`);
  });
  (p['meta'] as Json)['helplineContact'] = phoneIds[pick % phoneIds.length];
  return p as unknown as Pack;
}

function configOf(pack: Pack): MachineConfig {
  const r = toMachineConfig(pack);
  if (!r.ok) throw new Error(`toMachineConfig failed: ${r.error.map((i) => i.rule).join(',')}`);
  return r.value;
}

// ---------- P5 ----------
function expectMapsFaithfully(pack: Pack): void {
  const before = structuredClone(pack); // exact copy (D105)
  const cfg = configOf(pack);
  expect(pack).toStrictEqual(before); // mapper does not mutate its input
  expect(
    cfg.steps.map((s) => ({ id: s.id, critical: s.critical, requires: [...s.requires] })),
  ).toEqual(pack.steps.map((s) => ({ id: s.id, critical: s.critical, requires: [...s.requires] })));
  const contact = pack.contacts.find((c) => c.id === pack.meta.helplineContact);
  expect(contact).toBeDefined();
  expect(cfg.helpline).toEqual({
    label: contact?.name,
    number: contact?.value,
    sourceUrl: contact?.source.url,
    asOf: contact?.source.asOf,
  });
  expect(validateMachineConfig(cfg).ok).toBe(true);
}

test('country-packs R2.1: fixture packs map to a config with the same steps and the helpline contact', () => {
  expectMapsFaithfully(validPack());
  expectMapsFaithfully(releaseReadyPack());
});

test('country-packs R2.2: any pack with earlier-only requires maps with ids, critical flags, requires and order kept', () => {
  fc.assert(
    fc.property(
      fc.array(extraArb, { maxLength: 10 }),
      fc.array(phoneArb, { maxLength: 3 }),
      fc.nat(10),
      (extras, phones, pick) => {
        expectMapsFaithfully(buildPack(extras, phones, pick));
      },
    ),
    fcConfig(),
  );
});

// ---------- PACK-META-5 ----------
function expectMeta5(r: ReturnType<typeof toMachineConfig>): void {
  if (r.ok) throw new Error('expected PACK-META-5');
  expect(r.error.map((i) => i.code)).toEqual(r.error.map(() => 'GATE-PACK'));
  expect(r.error.some((i) => i.rule === 'PACK-META-5' && i.path === 'meta.helplineContact')).toBe(
    true,
  );
}

test('country-packs R2.1: a draft pack returns PACK-META-5 at meta.helplineContact', () => {
  const p = cloneJson(validPack()) as unknown as Json;
  (p['meta'] as Json)['status'] = 'draft';
  expectMeta5(toMachineConfig(p as unknown as Pack));
});

test('country-packs R2.1: a pack with no helplineContact returns PACK-META-5', () => {
  const p = cloneJson(validPack()) as unknown as Json;
  delete (p['meta'] as Json)['helplineContact'];
  expectMeta5(toMachineConfig(p as unknown as Pack));
});

test('country-packs R2.1: a helpline source without an https url returns PACK-META-5', () => {
  const variants: Json[] = [
    { asOf: '2026-11-13', status: 'needs-official-url' },
    { url: 'http://www.example.org/x', asOf: '2026-11-13' },
    { url: '', asOf: '2026-11-13' },
    { url: 'ftp://www.example.org/x', asOf: '2026-11-13' },
  ];
  for (const source of variants) {
    const p = cloneJson(validPack()) as unknown as Json;
    const contact = (p['contacts'] as Json[]).find((c) => c['id'] === 'helpline-main') as Json;
    contact['source'] = source;
    expectMeta5(toMachineConfig(p as unknown as Pack));
  }
});

test('country-packs R2.1: any generated pack marked draft is refused', () => {
  fc.assert(
    fc.property(fc.array(extraArb, { maxLength: 6 }), (extras) => {
      const p = buildPack(extras, [], 0) as unknown as Json;
      (p['meta'] as Json)['status'] = 'draft';
      expectMeta5(toMachineConfig(p as unknown as Pack));
    }),
    fcConfig(),
  );
});

// ---------- P6 ----------
const NOW0 = 1_800_000_000_000;
let tick = 0;
function draft(id: string, type: 'CASE_OPENED' | 'STEP_COMPLETED', payload: unknown): EventDraft {
  return { id, type, payload } as EventDraft;
}
function act(log: CaseLog, d: EventDraft, cfg: MachineConfig): CaseLog {
  tick += 1;
  const r = applyAction(log, d, NOW0 + tick, cfg);
  if (!r.ok) throw new Error(`applyAction refused ${d.type}: ${r.error.code}`);
  return r.value;
}
function phaseOf(log: CaseLog, cfg: MachineConfig): string {
  const s = reduceCase(log, cfg);
  if (!s.ok) throw new Error(`reduceCase failed: ${s.error.code}`);
  return s.value.phase;
}
function opened(pack: Pack, cfg: MachineConfig): CaseLog {
  return act(
    [],
    draft('open-1', 'CASE_OPENED', { country: pack.meta.country, packVersion: pack.meta.version }),
    cfg,
  );
}

function expectBindsOnLastCritical(pack: Pack): void {
  const cfg = configOf(pack);
  let log = opened(pack, cfg);
  const lastCritical = pack.steps.map((s) => s.critical).lastIndexOf(true);
  expect(lastCritical).toBeGreaterThanOrEqual(0);
  pack.steps.forEach((s, i) => {
    log = act(log, draft(`done-${s.id}`, 'STEP_COMPLETED', { stepId: s.id }), cfg);
    const phase = phaseOf(log, cfg);
    if (i < lastCritical) expect(phase).not.toBe('BOUND');
    if (i === lastCritical) expect(phase).toBe('BOUND');
  });
}

function expectDeniedBeforeRequires(pack: Pack): void {
  const cfg = configOf(pack);
  pack.steps.forEach((step, i) => {
    for (const missing of step.requires) {
      // Complete earlier steps greedily, skipping `missing` and anything that needs a skipped step.
      let log = opened(pack, cfg);
      const done = new Set<string>();
      for (const e of pack.steps.slice(0, i)) {
        if (e.id === missing) continue;
        if (!e.requires.every((r) => done.has(r))) continue;
        log = act(log, draft(`done-${e.id}`, 'STEP_COMPLETED', { stepId: e.id }), cfg);
        done.add(e.id);
      }
      const r = applyAction(
        log,
        draft(`try-${step.id}`, 'STEP_COMPLETED', { stepId: step.id }),
        NOW0 + 999_999,
        cfg,
      );
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.code).toBe('E-TRANSITION-DENIED');
      expect(reduceCase(log, cfg).ok).toBe(true); // the old log is still a valid log, untouched
    }
  });
}

test('country-packs R2.3: completing steps in listed order binds exactly after the last critical step (validPack)', () => {
  expectBindsOnLastCritical(validPack());
});

test('country-packs R2.2: a step is denied (E-TRANSITION-DENIED) while one of its requires is not done (validPack)', () => {
  expectDeniedBeforeRequires(validPack());
});

test('country-packs R2.3: any generated pack binds exactly after its last critical step', () => {
  fc.assert(
    fc.property(fc.array(extraArb, { maxLength: 8 }), (extras) => {
      expectBindsOnLastCritical(buildPack(extras, [], 0));
    }),
    fcConfig(),
  );
});

test('country-packs R2.2: any generated pack denies a step whose requirement is missing and leaves the log unchanged', () => {
  fc.assert(
    fc.property(fc.array(extraArb, { maxLength: 8 }), (extras) => {
      expectDeniedBeforeRequires(buildPack(extras, [], 0));
    }),
    fcConfig(),
  );
});

test('country-packs R2.2: a denied step leaves the log byte-for-byte unchanged', () => {
  const pack = validPack();
  const cfg = configOf(pack);
  const log = opened(pack, cfg);
  const snapshot = JSON.stringify(log);
  const exact = structuredClone(log); // exact copy (D105); the string keeps the byte-for-byte claim
  const r = applyAction(
    log,
    draft('try-tell-bank', 'STEP_COMPLETED', { stepId: 'tell-bank' }),
    NOW0 + 5,
    cfg,
  );
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error.code).toBe('E-TRANSITION-DENIED');
  expect(JSON.stringify(log)).toBe(snapshot);
  expect(log).toStrictEqual(exact);
});

// ---------- registered packs (RED until task 6.1: data must be migrated and registered) ----------
test('country-packs R2.3: every registered ready pack binds after its last critical step (RED until task 6.1)', () => {
  expect(REGISTRY_FILES.length).toBeGreaterThan(0);
  for (const file of REGISTRY_FILES) {
    const code = file.slice(0, 2).toUpperCase() as CountryCode;
    const r = getPack(code);
    if (!r.ok) throw new Error(`getPack(${code}) failed: ${r.error.map((i) => i.rule).join(',')}`);
    if (r.value.meta.status !== 'ready') continue; // a draft pack has no core config
    expectBindsOnLastCritical(r.value);
    expectDeniedBeforeRequires(r.value);
  }
});

test('country-packs R2.1: every registered ready pack maps faithfully (RED until task 6.1)', () => {
  for (const file of REGISTRY_FILES) {
    const code = file.slice(0, 2).toUpperCase() as CountryCode;
    const r = getPack(code);
    if (!r.ok) throw new Error(`getPack(${code}) failed`);
    if (r.value.meta.status !== 'ready') continue;
    expectMapsFaithfully(r.value);
  }
});

// ---------- Edge values (D105, factory-line gate 2) ----------
// Expected results are read from to-machine-config.ts and core validateMachineConfig: the mapper needs a ready
// pack, a phone contact with an https source, and a config that core accepts (non-blank label and number,
// a step id of [a-z0-9.-]{1,48}, known requires, no cycle, one critical step, a month 1 to 12 date). Every
// refusal is the one PACK-META-5 issue. Only values the Pack type allows are used (text, numbers cast, never
// a missing section), because the mapper is fed validated packs.
const EDGE_LONG = 'Lng\u{1F383}'.repeat(25_000);
const EDGE_EMOJI = '\u{1F383}\u{1F987}';
const EDGE_NUMBERS: readonly number[] = [
  -0,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
];
const EDGE_BAD_TEXT: readonly unknown[] = ['', EDGE_EMOJI, EDGE_LONG, '__proto__', ...EDGE_NUMBERS];
const META5_RESULT = {
  ok: false,
  error: [{ code: 'GATE-PACK', rule: 'PACK-META-5', path: 'meta.helplineContact' }],
} as const;

function edgeShow(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v.slice(0, 12));
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  return Array.isArray(v) ? 'array' : typeof v;
}
function edgeNested(depth: number): unknown {
  let v: unknown = [];
  for (let i = 0; i < depth; i++) v = [v];
  return v;
}
/** validPack with one change made by `mutate` on its plain JSON view. */
function edgePack(mutate: (p: Json) => void): Pack {
  const p = cloneJson(validPack()) as unknown as Json;
  mutate(p);
  return p as unknown as Pack;
}
const edgeContact = (p: Json, i: number): Json => (p['contacts'] as Json[])[i] as Json;
const edgeStep = (p: Json, i: number): Json => (p['steps'] as Json[])[i] as Json;
const edgeMeta = (p: Json): Json => p['meta'] as Json;

/** The contract: no throw, pack unchanged, same result twice, a refusal is exactly the PACK-META-5 issue. */
function configContract(pack: Pack): ReturnType<typeof toMachineConfig> {
  const copy = structuredClone(pack);
  const a = toMachineConfig(pack);
  const b = toMachineConfig(pack);
  expect(pack).toEqual(copy);
  expect(a).toEqual(b);
  if (!a.ok) expect(a).toEqual(META5_RESULT);
  return a;
}
function expectRefused(
  label: string,
  values: readonly unknown[],
  build: (v: unknown) => Pack,
): void {
  for (const v of values) {
    const r = configContract(build(v));
    expect(r.ok, `${label} ${edgeShow(v)}`).toBe(false);
  }
}

test('country-packs R2.1: a helplineContact that names no contact, or is not text, is refused with PACK-META-5', () => {
  expectRefused(
    'helplineContact',
    [...EDGE_BAD_TEXT, 'constructor', 'toString', edgeNested(200)],
    (v) =>
      edgePack((p) => {
        edgeMeta(p)['helplineContact'] = v;
      }),
  );
});

test('country-packs R2.1: a contact named "constructor" is an ordinary contact and maps faithfully', () => {
  const pack = edgePack((p) => {
    edgeContact(p, 0)['id'] = 'constructor';
    edgeMeta(p)['helplineContact'] = 'constructor';
    edgeStep(p, 0)['contactRef'] = 'constructor';
  });
  expect(configContract(pack).ok).toBe(true);
  expectMapsFaithfully(pack);
});

test('country-packs R2.1: a helpline name or number that is blank or not text is refused; emoji, long and hostile text map faithfully', () => {
  for (const field of ['name', 'value']) {
    expectRefused(field, ['', '   ', ...EDGE_NUMBERS], (v) =>
      edgePack((p) => {
        edgeContact(p, 0)[field] = v;
      }),
    );
    for (const ok of [EDGE_EMOJI, EDGE_LONG, '__proto__', 'constructor']) {
      const pack = edgePack((p) => {
        edgeContact(p, 0)[field] = ok;
      });
      expect(configContract(pack).ok, `${field} ${edgeShow(ok)}`).toBe(true);
      expectMapsFaithfully(pack);
    }
  }
});

test('country-packs R2.1: a helpline asOf that is empty, emoji, long, month 13, month 0, day 32 or not text is refused', () => {
  expectRefused('asOf', [...EDGE_BAD_TEXT, '2026-13-01', '2026-00-10', '2026-01-32'], (v) =>
    edgePack((p) => {
      (edgeContact(p, 0)['source'] as Json)['asOf'] = v;
    }),
  );
});

test('country-packs R2.1: a helpline url that is empty, bare https://, upper-case scheme, http, emoji, long or not text is refused', () => {
  expectRefused(
    'url',
    [...EDGE_BAD_TEXT, 'https://', 'HTTPS://www.pib.gov.in/x', 'http://www.pib.gov.in/x'],
    (v) =>
      edgePack((p) => {
        (edgeContact(p, 0)['source'] as Json)['url'] = v;
      }),
  );
});

test('country-packs R2.1: a helpline contact that is not a phone is refused, whatever its type text', () => {
  expectRefused('type', [...EDGE_BAD_TEXT, 'constructor', 'url', 'instruction', 'Phone'], (v) =>
    edgePack((p) => {
      edgeContact(p, 0)['type'] = v;
    }),
  );
});

test('country-packs R2.1: a pack that is not ready is refused, whatever its status text', () => {
  expectRefused('status', [...EDGE_BAD_TEXT, 'draft', 'constructor', 'Ready'], (v) =>
    edgePack((p) => {
      edgeMeta(p)['status'] = v;
    }),
  );
});

test('country-packs R2.2: steps that core refuses (none, bad id, bad flag, unknown or cyclic requires, duplicate id, no critical step) are PACK-META-5', () => {
  expectRefused('no steps', [undefined], () =>
    edgePack((p) => {
      p['steps'] = [];
    }),
  );
  expectRefused('step id', [...EDGE_BAD_TEXT, 'A', 'a b'], (v) =>
    edgePack((p) => {
      edgeStep(p, 0)['id'] = v;
    }),
  );
  expectRefused('critical', ['', ...EDGE_NUMBERS], (v) =>
    edgePack((p) => {
      edgeStep(p, 0)['critical'] = v;
    }),
  );
  expectRefused('requires', ['__proto__', 'constructor', '', EDGE_EMOJI, EDGE_LONG], (v) =>
    edgePack((p) => {
      edgeStep(p, 1)['requires'] = [v];
    }),
  );
  expectRefused('self cycle', ['constructor', 'toString', 'a'], (v) =>
    edgePack((p) => {
      edgeStep(p, 2)['id'] = v;
      edgeStep(p, 2)['requires'] = [v];
    }),
  );
  expectRefused('duplicate id', [undefined], () =>
    edgePack((p) => {
      edgeStep(p, 1)['id'] = edgeStep(p, 0)['id'];
    }),
  );
  expectRefused('no critical step', [undefined], () =>
    edgePack((p) => {
      for (const s of p['steps'] as Json[]) s['critical'] = false;
    }),
  );
});

test('country-packs R2.2: a step named "constructor" and a step with no requires are accepted and keep their order', () => {
  const named = edgePack((p) => {
    edgeStep(p, 2)['id'] = 'constructor';
  });
  expect(configContract(named).ok).toBe(true);
  expectMapsFaithfully(named);
  const free = edgePack((p) => {
    edgeStep(p, 1)['requires'] = [];
  });
  expect(configContract(free).ok).toBe(true);
  expectMapsFaithfully(free);
});
