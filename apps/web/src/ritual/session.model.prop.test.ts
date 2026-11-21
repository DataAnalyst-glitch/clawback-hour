// golden-hour-ritual task 2.8 (P10, R1.2, R1.3, R6.1, R6.2, R6.3): model-based test of the session reducer.
// A small reference model is written here from the requirements. It does not call the session code, and it does
// not copy the validators: command values come from fixed tables whose outcome is known from the spec
// (a 12-digit reference is valid for UPI and IMPS, a card number is never accepted, an amount becomes a band).
// After every command, the session must agree with the model, the helpline must be in the view, no step may be
// done before its prerequisite, the same command twice must add no event, and the input must not change.
import { MASK_TOKEN, reduceCase, type MachineConfig } from '@clawback/core';
import { getPack, toMachineConfig } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { DETAIL_KEYS, type DetailField, type DetailKey, type Details } from './details';
import {
  restoreSession,
  sessionView,
  startSession,
  step,
  type Command,
  type Session,
  type SessionInit,
} from './session';

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const machine = toMachineConfig(pack.value);
if (!machine.ok) throw new Error('IN machine config must build for these tests');
const CONFIG: MachineConfig = machine.value;
const INIT: SessionInit = {
  config: CONFIG,
  formats: pack.value.refFormats,
  country: 'IN',
  packVersion: pack.value.meta.version,
};
const CRITICAL = CONFIG.steps.filter((s) => s.critical).map((s) => s.id);
const T0 = 1_700_000_000_000;
const EMOJI = '\ud83d\ude00';

// ---- value tables (outcomes known from the requirements) ----

const STEP_IDS = [...CONFIG.steps.map((s) => s.id), 'nope', '__proto__', 'constructor', '', 'a.b'];
const BAD_KEYS = ['__proto__', 'constructor', '', 'toString', 'ackRef'];
const GOOD_PROPOSALS = [
  '5,000',
  'Example Bank',
  '\u0c30\u0c35\u0c3f',
  'UPI',
  'upi',
  '__proto__',
  EMOJI,
];
const BAD_PROPOSALS = ['', 'a\nb', 'x'.repeat(65), '4111 1111 1111 1111', 'OTP 481516'];
const EDITS: readonly (readonly [string, string])[] = [
  ['hello', 'hello'],
  ['upi', 'upi'],
  ['imps', 'imps'],
  ['cash', 'cash'],
  ['', ''],
  ['OTP 481516', `OTP ${MASK_TOKEN}`],
  ['x'.repeat(100), 'x'.repeat(64)],
  [EMOJI.repeat(40), EMOJI.repeat(32)],
  ['123456789012', '123456789012'],
];
const GENERIC_OK = ['Example Bank', 'upi', 'imps', 'cash', '\u0c30\u0c35\u0c3f'];
const GENERIC_BAD = ['', 'a\nb', 'x'.repeat(65)];
const REF_ANY = ['123456789012'];
const REF_FREE = ['AB-12-cd', 'UTR9', '12345'];
const REF_BAD = ['', 'a\nb', '4111111111111111', 'OTP 481516', 'x'.repeat(65)];
const TIME_OK = ['12 Mar 2026 10:30', 'Today morning'];
const TIME_BAD = ['', '4111111111111111', 'OTP 481516', 'a\nb'];
const AMOUNT_OK: Readonly<Record<string, string>> = {
  '5,000': '1000-9999',
  '999': '0-999',
  '1,00,000': '100000-999999',
};
const AMOUNT_BAD = ['abc', '', '-0', 'NaN', 'Infinity'];
const ACK_OK = ['1234567', 'ACK-77-AB', '12345678901234'];
const ACK_BAD = ['', '4111111111111111', 'a\nb', 'x'.repeat(65)];

const CONFIRM_PAIRS: readonly (readonly [string, string])[] = [
  ...BAD_KEYS.map((k): readonly [string, string] => [k, 'x']),
  ...(['paymentMode', 'bankOrApp', 'beneficiary', 'scamType'] as const).flatMap((key) =>
    [...GENERIC_OK, ...GENERIC_BAD].map((v): readonly [string, string] => [key, v]),
  ),
  ...[...REF_ANY, ...REF_FREE, ...REF_BAD].map((v): readonly [string, string] => ['reference', v]),
  ...[...TIME_OK, ...TIME_BAD].map((v): readonly [string, string] => ['incidentTime', v]),
  ...[...Object.keys(AMOUNT_OK), ...AMOUNT_BAD].map((v): readonly [string, string] => [
    'amount',
    v,
  ]),
];

// ---- the reference model ----

interface ModelField {
  value: string;
  status: DetailField['status'];
}
interface Model {
  opened: boolean;
  done: string[];
  details: Map<string, ModelField>;
  facts: Map<string, string>;
  ack: string | undefined;
  events: number;
}

const freshModel = (): Model => ({
  opened: false,
  done: [],
  details: new Map(),
  facts: new Map(),
  ack: undefined,
  events: 0,
});

function setFact(model: Model, key: string, value: string): void {
  if (model.facts.get(key) !== value) {
    model.facts.set(key, value);
    model.events += 1;
  }
}

/** Applies one command to the model. Returns true when the command is accepted. */
function applyToModel(model: Model, command: Command): boolean {
  switch (command.type) {
    case 'open':
      if (!model.opened) {
        model.opened = true;
        model.events += 1;
      }
      return true;
    case 'completeStep': {
      const def = CONFIG.steps.find((s) => s.id === command.stepId);
      if (!model.opened || def === undefined) return false;
      if (model.done.includes(def.id)) return true;
      if (!def.requires.every((r) => model.done.includes(r))) return false;
      model.done.push(def.id);
      model.events += 1;
      return true;
    }
    case 'proposeFields':
      for (const key of DETAIL_KEYS) {
        const field = command.fields[key];
        if (field === undefined || !GOOD_PROPOSALS.includes(field.value)) continue;
        const existing = model.details.get(key);
        if (existing === undefined || existing.status === 'proposed') {
          model.details.set(key, { value: field.value, status: 'proposed' });
        }
      }
      return true;
    case 'editField': {
      if (!(DETAIL_KEYS as readonly string[]).includes(command.key)) return false;
      const row = EDITS.find(([input]) => input === command.value);
      if (row === undefined) throw new Error('test table: unknown edit value');
      model.details.set(command.key, { value: row[1], status: 'edited' });
      return true;
    }
    case 'enterField': {
      // confirm-flow-silent-drop R1.1: a typed value is edited first, then an enter-confirm check runs.
      // A refused confirm is not an error: the edited value stays and no message is shown.
      if (!(DETAIL_KEYS as readonly string[]).includes(command.key)) return false;
      const row = EDITS.find(([input]) => input === command.value);
      if (row === undefined) throw new Error('test table: unknown edit value');
      model.details.set(command.key, { value: row[1], status: 'edited' });
      enterConfirmInModel(model, command.key, row[1]);
      return true;
    }
    case 'confirmField':
      return confirmInModel(model, command.key, command.value);
    case 'enterAck':
      if (!model.opened || !ACK_OK.includes(command.value)) return false;
      model.ack = command.value;
      setFact(model, 'ack_ref', command.value);
      return true;
    case 'dismissError':
      return true;
  }
}

function confirmInModel(model: Model, key: string, value: string): boolean {
  if (!model.opened || !(DETAIL_KEYS as readonly string[]).includes(key)) return false;
  const mode = (model.details.get('paymentMode')?.value ?? '').trim().toLowerCase();
  if (key === 'amount') {
    const band = Object.hasOwn(AMOUNT_OK, value) ? AMOUNT_OK[value] : undefined;
    if (band === undefined) return false;
    model.details.set(key, { value, status: 'confirmed' });
    setFact(model, 'amount_range', band);
    return true;
  }
  if (key === 'reference') {
    const strict = mode === 'upi' || mode === 'imps';
    const accepted = REF_ANY.includes(value) || (REF_FREE.includes(value) && !strict);
    if (!accepted) return false;
    model.details.set(key, { value, status: 'confirmed' });
    setFact(model, 'utr', value);
    return true;
  }
  if (key === 'incidentTime') {
    if (!TIME_OK.includes(value)) return false;
    model.details.set(key, { value, status: 'confirmed' });
    setFact(model, 'incident_date', value);
    return true;
  }
  if (!GENERIC_OK.includes(value)) return false;
  model.details.set(key, { value, status: 'confirmed' });
  return true;
}

// ---- enterField rules (confirm-flow-silent-drop R1.1, bugfix 2.1 and 3.3) ----
// Written from the requirement text, apart from confirmInModel. Only enterField uses them.
// A value that is not confirmed stays 'edited'. A session that is not opened never confirms.

/** Amounts that parse to a band. Same table as AMOUNT_OK, plus the one 12-digit EDITS value (7 or more digits: top band). */
const ENTER_AMOUNT_OK: Readonly<Record<string, string>> = {
  ...AMOUNT_OK,
  '123456789012': '1000000+',
};

function isOneLineOf1To64(value: string): boolean {
  return value.length >= 1 && value.length <= 64 && !/[\r\n]/.test(value);
}

/**
 * Spec (golden-hour-ritual C21 / owner D-4): a reference or time is refused when it is card-like, or when masking
 * would change it. enterField masks the typed text first (editField), so the value that reaches the check is
 * already masked and masking it again changes nothing. Masked text such as "OTP ••••" holds no secret and is
 * therefore confirmed. The raw secret is never stored: the regression test in session.enter-field.test.ts checks this.
 */
function isSensitiveForEnter(value: string): boolean {
  return /^\d{13,19}$/.test(value.replace(/[ -]/g, ''));
}

function enterConfirmInModel(model: Model, key: string, value: string): void {
  if (!model.opened) return;
  const mode = (model.details.get('paymentMode')?.value ?? '').trim().toLowerCase();
  const confirm = (): void => {
    model.details.set(key, { value, status: 'confirmed' });
  };
  if (key === 'amount') {
    const band = Object.hasOwn(ENTER_AMOUNT_OK, value) ? ENTER_AMOUNT_OK[value] : undefined;
    if (band === undefined || !isOneLineOf1To64(value)) return;
    confirm();
    setFact(model, 'amount_range', band);
    return;
  }
  if (!isOneLineOf1To64(value)) return;
  if (key === 'reference') {
    if (isSensitiveForEnter(value)) return;
    const strict = mode === 'upi' || mode === 'imps';
    // A 12-digit reference is valid in every mode. Any other value is free-form: only a non-strict mode takes it.
    if (!REF_ANY.includes(value) && strict) return;
    confirm();
    setFact(model, 'utr', value);
    return;
  }
  if (key === 'incidentTime') {
    if (isSensitiveForEnter(value)) return;
    confirm();
    setFact(model, 'incident_date', value);
    return;
  }
  confirm();
}

// ---- generators ----

const proposeArb: fc.Arbitrary<Command> = fc
  .uniqueArray(fc.constantFrom(...DETAIL_KEYS), { minLength: 1, maxLength: DETAIL_KEYS.length })
  .chain((keys) =>
    fc
      .array(
        fc.tuple(
          fc.constantFrom(...GOOD_PROPOSALS, ...BAD_PROPOSALS),
          fc.constantFrom<DetailField['status']>('proposed', 'edited', 'confirmed'),
        ),
        { minLength: keys.length, maxLength: keys.length },
      )
      .map((rows): Command => {
        const fields: { -readonly [K in DetailKey]?: DetailField } = {};
        keys.forEach((key, i) => {
          const row = rows[i];
          if (row !== undefined) fields[key] = { value: row[0], status: row[1] };
        });
        const typed: Details = fields;
        return { type: 'proposeFields', fields: typed };
      }),
  );

const commandArb: fc.Arbitrary<Command> = fc.oneof(
  { weight: 2, arbitrary: fc.constant<Command>({ type: 'open' }) },
  {
    weight: 10,
    arbitrary: fc
      .constantFrom(...STEP_IDS)
      .map((stepId): Command => ({ type: 'completeStep', stepId })),
  },
  { weight: 3, arbitrary: proposeArb },
  {
    weight: 4,
    arbitrary: fc
      .tuple(
        fc.constantFrom(...DETAIL_KEYS, ...BAD_KEYS),
        fc.constantFrom(...EDITS.map((e) => e[0])),
      )
      .map(([key, value]): Command => ({ type: 'editField', key, value })),
  },
  {
    weight: 4,
    arbitrary: fc
      .tuple(
        fc.constantFrom(...DETAIL_KEYS, ...BAD_KEYS),
        fc.constantFrom(...EDITS.map((e) => e[0])),
      )
      .map(([key, value]): Command => ({ type: 'enterField', key, value })),
  },
  {
    weight: 8,
    arbitrary: fc
      .constantFrom(...CONFIRM_PAIRS)
      .map(([key, value]): Command => ({ type: 'confirmField', key, value })),
  },
  {
    weight: 3,
    arbitrary: fc
      .constantFrom(...ACK_OK, ...ACK_BAD)
      .map((value): Command => ({ type: 'enterAck', value })),
  },
  { weight: 1, arbitrary: fc.constant<Command>({ type: 'dismissError' }) },
);

// ---- checks ----

function plainDetails(details: Details): Record<string, ModelField> {
  const out: Record<string, ModelField> = {};
  for (const key of DETAIL_KEYS) {
    if (!Object.hasOwn(details, key)) continue;
    const field = details[key];
    if (field !== undefined) out[key] = { value: field.value, status: field.status };
  }
  return out;
}

function factsOf(session: Session): Record<string, string> {
  const state = reduceCase(session.log, session.config);
  if (!state.ok) throw new Error('log must verify');
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(state.value.facts)) out[key] = value;
  return out;
}

function assertAgrees(session: Session, model: Model, accepted: boolean): void {
  const view = sessionView(session);
  expect(view.helpline.number).toBe('1930');
  expect(view.opened).toBe(model.opened);
  expect(view.completedSteps).toEqual(model.done);
  expect(view.progress).toEqual({ done: model.done.length, total: CONFIG.steps.length });
  expect(view.bound).toBe(CRITICAL.every((id) => model.done.includes(id)));
  expect(session.log).toHaveLength(model.events);
  expect(factsOf(session)).toEqual(Object.fromEntries(model.facts));
  expect(plainDetails(session.details)).toEqual(Object.fromEntries(model.details));
  expect(session.ackRef).toBe(model.ack);
  expect(session.error !== undefined).toBe(!accepted);
}

function assertStepsInOrder(session: Session): void {
  const seen: string[] = [];
  for (const event of session.log) {
    if (event.type !== 'STEP_COMPLETED') continue;
    const def = CONFIG.steps.find((s) => s.id === event.payload.stepId);
    expect(def).toBeDefined();
    expect(def?.requires.every((r) => seen.includes(r))).toBe(true);
    expect(seen).not.toContain(event.payload.stepId);
    seen.push(event.payload.stepId);
  }
}

test('golden-hour-ritual R1.2 R1.3 R6.1 R6.2 R6.3 confirm-flow-silent-drop R1.1: any command sequence agrees with the model', () => {
  fc.assert(
    fc.property(fc.array(commandArb, { maxLength: 60 }), (commands) => {
      let session = startSession(INIT);
      const model = freshModel();
      commands.forEach((command, i) => {
        const previous = session;
        const snapshot = structuredClone(previous);
        const now = T0 + i * 10;
        const accepted = applyToModel(model, command);
        session = step(previous, command, now);
        expect(previous).toEqual(snapshot);
        assertAgrees(session, model, accepted);
        // The same command again adds no event.
        const again = step(session, command, now + 5);
        expect(again.log).toEqual(session.log);
      });
      assertStepsInOrder(session);
      // Replay: the saved log gives the same steps.
      const restored = restoreSession(INIT, session.log);
      expect(restored.ok).toBe(true);
      if (restored.ok) {
        expect(sessionView(restored.value).completedSteps).toEqual(model.done);
        expect(restored.value.log).toEqual(session.log);
      }
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R6.3: the case is bound exactly when the chain of critical steps is done', () => {
  fc.assert(
    fc.property(fc.array(fc.constantFrom(...STEP_IDS), { maxLength: 80 }), (ids) => {
      let session = step(startSession(INIT), { type: 'open' }, T0);
      ids.forEach((stepId, i) => {
        session = step(session, { type: 'completeStep', stepId }, T0 + 1 + i);
      });
      const done = sessionView(session).completedSteps;
      expect(sessionView(session).bound).toBe(CRITICAL.every((id) => done.includes(id)));
      expect(sessionView(session).helpline.number).toBe('1930');
      assertStepsInOrder(session);
    }),
    fcConfig(),
  );
});

// ---- ui-calm-polish Property 2 (R2.1, R2.6): the 6-step IN order ----
// The reference order and prerequisites are written here from the requirements, not read from the pack.
const IN_ORDER = [
  'tell',
  'evidence',
  'call-1930',
  'save-ack',
  'bank-block',
  'portal-complaint',
] as const;
const IN_REQUIRES: Readonly<Record<(typeof IN_ORDER)[number], readonly string[]>> = {
  tell: [],
  evidence: ['tell'],
  'call-1930': ['evidence'],
  'save-ack': ['call-1930'],
  'bank-block': ['save-ack'],
  'portal-complaint': ['save-ack'],
};

test('ui-calm-polish R2.1: the pack lists the IN steps in the 6-step reference order', () => {
  expect(CONFIG.steps.map((s) => s.id)).toEqual([...IN_ORDER]);
});

test('ui-calm-polish R2.1 R2.6: Feature: ui-calm-polish, Property 2: the IN ritual runs in the 6-step order and denies out-of-order steps', () => {
  fc.assert(
    fc.property(fc.array(fc.constantFrom(...IN_ORDER), { maxLength: 40 }), (ids) => {
      let session = step(startSession(INIT), { type: 'open' }, T0);
      const done: string[] = [];
      ids.forEach((stepId, i) => {
        const before = session;
        const ready = IN_REQUIRES[stepId].every((r) => done.includes(r));
        session = step(before, { type: 'completeStep', stepId }, T0 + 1 + i);
        if (ready) {
          expect(session.error, stepId).toBeUndefined();
          if (!done.includes(stepId)) done.push(stepId);
        } else {
          expect(session.error, stepId).toEqual({ code: 'E-TRANSITION-DENIED' });
          expect(session.log, stepId).toEqual(before.log);
        }
      });
      const view = sessionView(session);
      expect(view.completedSteps).toEqual(done);
      expect(view.progress).toEqual({ done: done.length, total: 6 });
      expect(view.helpline.number).toBe('1930');
      const restored = restoreSession(INIT, session.log);
      expect(restored.ok).toBe(true);
      if (restored.ok) {
        // Errors are transient, not events, so replay cannot restore one: compare with the error cleared.
        const settled = sessionView(step(session, { type: 'dismissError' }, T0 + 10_000));
        expect(settled.error).toBeUndefined();
        expect(sessionView(restored.value)).toEqual(settled);
        expect(restored.value.log).toEqual(session.log);
      }
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R2.1: Property 2 fixed examples: every step is denied before its prerequisite', () => {
  const base = step(startSession(INIT), { type: 'open' }, T0);
  for (const id of IN_ORDER.filter((s) => s !== 'tell')) {
    const result = step(base, { type: 'completeStep', stepId: id }, T0 + 1);
    expect(result.error, id).toEqual({ code: 'E-TRANSITION-DENIED' });
    expect(result.log, id).toEqual(base.log);
  }
  const confirm = step(base, { type: 'completeStep', stepId: 'confirm' }, T0 + 1);
  expect(confirm.error).toBeDefined();
  expect(confirm.log).toEqual(base.log);
});
