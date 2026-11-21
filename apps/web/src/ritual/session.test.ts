// golden-hour-ritual task 2.8 (R1.1, R1.2, R1.3, R6.1, R6.2, R6.3): fixed examples for the session reducer.
// The model-based property test is session.model.prop.test.ts. Examples here pin the exact behaviour.
// API followed: startSession(init), restoreSession(init, log), step(session, command, now), sessionView(session).
// Assumptions (design is silent), reported to the owner:
//  - confirming a field or entering an acknowledgement number before the case is opened is E-TRANSITION-DENIED;
//  - a proposal never replaces a field that is confirmed OR edited (the person's own work wins);
//  - a failed command leaves log, details and ackRef unchanged and sets `error` (code, and a field name only).
import { MASK_TOKEN, reduceCase, type CaseLog, type MachineConfig } from '@clawback/core';
import { getPack, toMachineConfig } from '@clawback/packs';
import { expect, test } from 'vitest';
import type { Details } from './details';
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
const T0 = 1_700_000_000_000;
const CHAIN = ['tell', 'evidence', 'call-1930', 'save-ack', 'bank-block'] as const;

function run(session: Session, commands: readonly Command[], from = T0): Session {
  let current = session;
  commands.forEach((command, i) => {
    current = step(current, command, from + i * 10);
  });
  return current;
}

const opened = (): Session => run(startSession(INIT), [{ type: 'open' }]);

function factsOf(session: Session): Readonly<Record<string, string | undefined>> {
  const state = reduceCase(session.log, session.config);
  if (!state.ok) throw new Error('log must verify');
  return state.value.facts;
}

test('golden-hour-ritual R1.3: a new session has the helpline, no case and the first step', () => {
  const view = sessionView(startSession(INIT));
  expect(view.opened).toBe(false);
  expect(view.helpline.number).toBe('1930');
  expect(view.next?.id).toBe('tell');
  expect(view.progress).toEqual({ done: 0, total: CONFIG.steps.length });
  expect(view.bound).toBe(false);
  expect(view.error).toBeUndefined();
});

test('ui-calm-polish R2.1 R2.6: the IN ritual has 6 steps and no confirm step', () => {
  expect(CONFIG.steps).toHaveLength(6);
  expect(sessionView(startSession(INIT)).progress.total).toBe(6);
  expect(CONFIG.steps.map((s) => s.id)).not.toContain('confirm');
});

test('golden-hour-ritual R1.1: open creates one case event, and opening twice adds nothing', () => {
  const once = opened();
  expect(once.log).toHaveLength(1);
  expect(sessionView(once).opened).toBe(true);
  const twice = step(once, { type: 'open' }, T0 + 99);
  expect(twice.log).toEqual(once.log);
  expect(twice.error).toBeUndefined();
});

test('golden-hour-ritual R1.2: steps follow the pack order, and a step before its prerequisite is denied', () => {
  const base = opened();
  const early = step(base, { type: 'completeStep', stepId: 'evidence' }, T0 + 1);
  expect(early.log).toEqual(base.log);
  expect(early.error).toEqual({ code: 'E-TRANSITION-DENIED' });
  const first = step(base, { type: 'completeStep', stepId: 'tell' }, T0 + 1);
  expect(first.error).toBeUndefined();
  expect(sessionView(first).next?.id).toBe('evidence');
  expect(sessionView(first).progress.done).toBe(1);
});

test('golden-hour-ritual R1.2: a step before the case is open is denied', () => {
  const result = step(startSession(INIT), { type: 'completeStep', stepId: 'tell' }, T0);
  expect(result.log).toEqual([]);
  expect(result.error).toEqual({ code: 'E-TRANSITION-DENIED' });
});

test('golden-hour-ritual R6.2 R6.3: the case is bound only when every critical step is done', () => {
  let session = opened();
  CHAIN.forEach((stepId, i) => {
    expect(sessionView(session).bound).toBe(false);
    session = step(session, { type: 'completeStep', stepId }, T0 + 100 + i);
    expect(session.error).toBeUndefined();
  });
  const view = sessionView(session);
  expect(view.bound).toBe(true);
  expect(view.progress).toEqual({ done: CHAIN.length, total: CONFIG.steps.length });
  expect(view.next?.id).toBe('portal-complaint');
  expect(view.helpline.number).toBe('1930');
});

test('golden-hour-ritual R6.1: completing the same step twice adds one event', () => {
  const once = run(opened(), [{ type: 'completeStep', stepId: 'tell' }]);
  const twice = step(once, { type: 'completeStep', stepId: 'tell' }, T0 + 500);
  expect(twice.log).toEqual(once.log);
  expect(twice.error).toBeUndefined();
});

const BAD_STEP_IDS = [
  '',
  'nope',
  '__proto__',
  'constructor',
  'a.b',
  ' ',
  'x'.repeat(1000),
  '\ud83d\ude00',
];

test('golden-hour-ritual R1.2: an unknown or hostile step id is refused and nothing changes', () => {
  const base = opened();
  for (const stepId of BAD_STEP_IDS) {
    const result = step(base, { type: 'completeStep', stepId }, T0 + 1);
    expect(result.log, stepId).toEqual(base.log);
    expect(result.error?.code, stepId).toBeDefined();
  }
});

test('golden-hour-ritual R6.1: a bad `now` is refused with a code, and the log stays', () => {
  const base = startSession(INIT);
  for (const now of [NaN, Infinity, -Infinity, -1, 1.5]) {
    const result = step(base, { type: 'open' }, now);
    expect(result.log).toEqual([]);
    expect(result.error?.code).toBe('E-EVENT-INVALID');
  }
  expect(step(base, { type: 'open' }, -0).log).toHaveLength(1);
});

test('golden-hour-ritual R6.1: a clock that goes backwards still appends', () => {
  const base = run(opened(), [{ type: 'completeStep', stepId: 'tell' }], T0 + 1000);
  const next = step(base, { type: 'completeStep', stepId: 'evidence' }, 5);
  expect(next.error).toBeUndefined();
  expect(next.log).toHaveLength(3);
});

test('golden-hour-ritual R2.2: a proposal is always Proposed, even if it claims to be confirmed', () => {
  const fields: Details = {
    amount: { value: '5,000', status: 'confirmed' },
    bankOrApp: { value: 'Example Bank', status: 'edited' },
  };
  const view = sessionView(step(opened(), { type: 'proposeFields', fields }, T0 + 1));
  expect(view.details).toEqual({
    amount: { value: '5,000', status: 'proposed' },
    bankOrApp: { value: 'Example Bank', status: 'proposed' },
  });
});

test('golden-hour-ritual R2.2: a proposal never replaces a confirmed or edited field', () => {
  let session = run(opened(), [
    { type: 'editField', key: 'bankOrApp', value: 'My Bank' },
    { type: 'editField', key: 'reference', value: '123456789012' },
    { type: 'confirmField', key: 'reference', value: '123456789012' },
  ]);
  session = step(
    session,
    {
      type: 'proposeFields',
      fields: {
        bankOrApp: { value: 'Other Bank', status: 'proposed' },
        reference: { value: '999999999999', status: 'proposed' },
        scamType: { value: 'job', status: 'proposed' },
      },
    },
    T0 + 50,
  );
  expect(session.details.bankOrApp).toEqual({ value: 'My Bank', status: 'edited' });
  expect(session.details.reference?.value).toBe('123456789012');
  expect(session.details.reference?.status).toBe('confirmed');
  expect(session.details.scamType).toEqual({ value: 'job', status: 'proposed' });
});

test('golden-hour-ritual R2.4: a proposal with a secret, a card number or a line break is dropped', () => {
  const bad = ['', 'a\nb', 'x'.repeat(65), '4111 1111 1111 1111', 'OTP 481516'];
  for (const value of bad) {
    const session = step(
      opened(),
      { type: 'proposeFields', fields: { beneficiary: { value, status: 'proposed' } } },
      T0 + 1,
    );
    expect(session.details.beneficiary, value).toBeUndefined();
  }
});

test('golden-hour-ritual R2.4: an edit is masked and cut to 64 characters', () => {
  const masked = step(opened(), { type: 'editField', key: 'beneficiary', value: 'OTP 481516' }, 1);
  expect(masked.details.beneficiary).toEqual({ value: `OTP ${MASK_TOKEN}`, status: 'edited' });
  const long = step(
    opened(),
    { type: 'editField', key: 'bankOrApp', value: 'x'.repeat(100_000) },
    1,
  );
  expect(long.details.bankOrApp?.value).toBe('x'.repeat(64));
  const emoji = step(
    opened(),
    { type: 'editField', key: 'scamType', value: '\ud83d\ude00'.repeat(40) },
    1,
  );
  expect(emoji.details.scamType?.value).toBe('\ud83d\ude00'.repeat(32));
}, 60_000);

test('golden-hour-ritual R2.2: an edit with an unknown key is refused', () => {
  for (const key of ['__proto__', 'constructor', '', 'toString', 'ackRef']) {
    const base = opened();
    const result = step(base, { type: 'editField', key, value: 'x' }, 1);
    expect(result.details, key).toEqual({});
    expect(result.error).toEqual({ code: 'E-VALIDATION', field: 'key' });
  }
});

test('golden-hour-ritual R3.2: a reference that fails the pack format cannot be confirmed', () => {
  const base = run(opened(), [{ type: 'editField', key: 'paymentMode', value: ' UPI ' }]);
  for (const value of ['12345', 'abcdefghijkl', '1234567890123', '']) {
    const result = step(base, { type: 'confirmField', key: 'reference', value }, T0 + 40);
    expect(result.log, value).toEqual(base.log);
    expect(result.details, value).toEqual(base.details);
    expect(result.error, value).toEqual({ code: 'E-VALIDATION', field: 'reference' });
  }
});

test('golden-hour-ritual R3.4: a confirmed reference and incident time are saved as facts, once', () => {
  const base = run(opened(), [{ type: 'editField', key: 'paymentMode', value: 'upi' }]);
  const once = step(
    base,
    { type: 'confirmField', key: 'reference', value: '123456789012' },
    T0 + 40,
  );
  expect(once.error).toBeUndefined();
  expect(factsOf(once)['utr']).toBe('123456789012');
  const again = step(
    once,
    { type: 'confirmField', key: 'reference', value: '123456789012' },
    T0 + 50,
  );
  expect(again.log).toEqual(once.log);
  const timed = step(
    once,
    { type: 'confirmField', key: 'incidentTime', value: '12 Mar 2026 10:30' },
    T0 + 60,
  );
  expect(factsOf(timed)['incident_date']).toBe('12 Mar 2026 10:30');
  expect(timed.log).toHaveLength(once.log.length + 1);
  const changed = step(
    timed,
    { type: 'confirmField', key: 'reference', value: '999999999999' },
    T0 + 70,
  );
  expect(factsOf(changed)['utr']).toBe('999999999999');
  expect(changed.log).toHaveLength(timed.log.length + 1);
});

test('golden-hour-ritual R3.4: details with no fact key are confirmed in memory only', () => {
  const base = opened();
  const result = step(
    base,
    { type: 'confirmField', key: 'bankOrApp', value: 'Example Bank' },
    T0 + 5,
  );
  expect(result.log).toEqual(base.log);
  expect(result.details.bankOrApp).toEqual({ value: 'Example Bank', status: 'confirmed' });
});

test('golden-hour-ritual R3.4: an unknown payment mode confirms with an unverified notice', () => {
  const result = step(
    opened(),
    { type: 'confirmField', key: 'reference', value: 'AB-12-cd' },
    T0 + 5,
  );
  expect(result.error).toBeUndefined();
  expect(result.details.reference).toEqual({
    value: 'AB-12-cd',
    status: 'confirmed',
    unverified: true,
  });
});

test('golden-hour-ritual R3.4: the amount is saved as a band, and a bad amount is refused', () => {
  const good = step(opened(), { type: 'confirmField', key: 'amount', value: '5,000' }, T0 + 5);
  expect(factsOf(good)['amount_range']).toBe('1000-9999');
  expect(JSON.stringify(good.log)).not.toContain('5,000');
  for (const value of ['abc', '', '-0', 'NaN', 'Infinity', '1.2.3']) {
    const base = opened();
    const result = step(base, { type: 'confirmField', key: 'amount', value }, T0 + 5);
    expect(result.error, value).toEqual({ code: 'E-VALIDATION', field: 'amount' });
    expect(result.log, value).toEqual(base.log);
  }
});

test('golden-hour-ritual R3.3: a card-like or secret-bearing value is never confirmed as a reference or time', () => {
  for (const key of ['reference', 'incidentTime']) {
    for (const value of ['4111111111111111', '4111 1111 1111 1111', 'OTP 481516']) {
      const base = opened();
      const result = step(base, { type: 'confirmField', key, value }, T0 + 5);
      expect(result.error, `${key} ${value}`).toEqual({ code: 'E-VALIDATION', field: key });
      expect(result.log).toEqual(base.log);
    }
  }
});

test('golden-hour-ritual R3.3: confirming or entering a number before the case is open is denied', () => {
  const base = startSession(INIT);
  const confirm = step(base, { type: 'confirmField', key: 'bankOrApp', value: 'Bank' }, T0);
  expect(confirm.error).toEqual({ code: 'E-TRANSITION-DENIED' });
  expect(confirm.details).toEqual({});
  const ack = step(base, { type: 'enterAck', value: '1234567' }, T0);
  expect(ack.error).toEqual({ code: 'E-TRANSITION-DENIED' });
  expect(ack.ackRef).toBeUndefined();
});

test('golden-hour-ritual R6.4: an acknowledgement number is stored exactly as entered', () => {
  for (const value of [
    '1234567',
    'ACK-77-AB',
    '12345678901234',
    'x'.repeat(64),
    '\u0c30\u0c35\u0c3f 7',
  ]) {
    const result = step(opened(), { type: 'enterAck', value }, T0 + 5);
    expect(result.error, value).toBeUndefined();
    expect(result.ackRef).toBe(value);
    expect(factsOf(result)['ack_ref']).toBe(value);
  }
});

test('golden-hour-ritual R6.4: entering the same number twice adds one event', () => {
  const once = step(opened(), { type: 'enterAck', value: '1234567' }, T0 + 5);
  const twice = step(once, { type: 'enterAck', value: '1234567' }, T0 + 6);
  expect(twice.log).toEqual(once.log);
});

test('golden-hour-ritual R6.4: a card-like, empty, long or multi-line acknowledgement is refused', () => {
  const values = [
    '4111111111111111',
    '4111 1111 1111 1111',
    '',
    'x'.repeat(65),
    'a\nb',
    'x'.repeat(100_000),
  ];
  const base = step(opened(), { type: 'enterAck', value: 'KEEP-1' }, T0 + 5);
  for (const value of values) {
    const result = step(base, { type: 'enterAck', value }, T0 + 6);
    expect(result.error, value.slice(0, 20)).toEqual({ code: 'E-VALIDATION', field: 'ackRef' });
    expect(result.ackRef).toBe('KEEP-1');
    expect(result.log).toEqual(base.log);
  }
}, 60_000);

test('golden-hour-ritual R6.1: dismissError clears the error and changes nothing else', () => {
  const failed = step(opened(), { type: 'completeStep', stepId: 'evidence' }, T0 + 1);
  expect(failed.error).toBeDefined();
  const cleared = step(failed, { type: 'dismissError' }, T0 + 2);
  expect(cleared.error).toBeUndefined();
  expect(cleared.log).toEqual(failed.log);
  expect(sessionView(failed).error).toEqual(failed.error);
});

test('golden-hour-ritual R6.1: commands never change the session they were given', () => {
  const commands: readonly Command[] = [
    { type: 'completeStep', stepId: 'tell' },
    { type: 'completeStep', stepId: 'evidence' },
    { type: 'proposeFields', fields: { amount: { value: '5', status: 'proposed' } } },
    { type: 'editField', key: 'amount', value: '7' },
    { type: 'confirmField', key: 'amount', value: '7' },
    { type: 'enterAck', value: '1234567' },
    { type: 'dismissError' },
  ];
  for (const command of commands) {
    const base = opened();
    const before = structuredClone(base);
    step(base, command, T0 + 1);
    expect(base).toEqual(before);
  }
});

test('golden-hour-ritual R6.1: restoring a saved log gives the same steps, and restores reference and time', () => {
  const session = run(opened(), [
    { type: 'completeStep', stepId: 'tell' },
    { type: 'completeStep', stepId: 'evidence' },
    { type: 'confirmField', key: 'reference', value: '123456789012' },
    { type: 'confirmField', key: 'incidentTime', value: '12 Mar 2026 10:30' },
    { type: 'enterAck', value: 'ACK-77-AB' },
  ]);
  const restored = restoreSession(INIT, session.log);
  expect(restored.ok).toBe(true);
  if (!restored.ok) return;
  const view = sessionView(restored.value);
  expect(view.completedSteps).toEqual(['tell', 'evidence']);
  expect(view.progress.done).toBe(2);
  expect(view.details.reference).toEqual({ value: '123456789012', status: 'confirmed' });
  expect(view.details.incidentTime).toEqual({ value: '12 Mar 2026 10:30', status: 'confirmed' });
  expect(view.ackRef).toBe('ACK-77-AB');
  expect(restored.value.log).toEqual(session.log);
});

test('golden-hour-ritual R6.1: an empty log restores to a new session, a tampered log is refused', () => {
  const empty = restoreSession(INIT, []);
  expect(empty.ok && sessionView(empty.value).opened).toBe(false);
  const session = run(opened(), [{ type: 'completeStep', stepId: 'tell' }]);
  const swapped: CaseLog = [...session.log].reverse();
  const bad = restoreSession(INIT, swapped);
  expect(bad.ok).toBe(false);
  if (!bad.ok) expect(['E-CHAIN-BROKEN', 'E-EVENT-INVALID']).toContain(bad.error.code);
});

test('golden-hour-ritual R1.3: the helpline is in the view after every kind of failure', () => {
  const failures: readonly Command[] = [
    { type: 'completeStep', stepId: '__proto__' },
    { type: 'confirmField', key: 'amount', value: 'abc' },
    { type: 'enterAck', value: '' },
    { type: 'editField', key: 'constructor', value: 'x' },
  ];
  for (const command of failures) {
    const view = sessionView(step(opened(), command, T0 + 1));
    expect(view.error).toBeDefined();
    expect(view.helpline.number).toBe('1930');
  }
});

test('golden-hour-ritual R2.4: no error ever holds the entered value', () => {
  const secret = 'OTP-481516-SECRET';
  const results = [
    step(opened(), { type: 'confirmField', key: 'reference', value: '4111111111111111' }, T0 + 1),
    step(opened(), { type: 'enterAck', value: secret + '\n' }, T0 + 1),
    step(opened(), { type: 'completeStep', stepId: secret }, T0 + 1),
  ];
  for (const result of results) {
    expect(result.error).toBeDefined();
    expect(JSON.stringify(result.error)).not.toContain('4111');
    expect(JSON.stringify(result.error)).not.toContain(secret);
  }
});
