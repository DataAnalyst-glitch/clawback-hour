// confirm-flow-silent-drop R1.1, R2.1 (bugfix 2.1, 3.3), golden-hour-ritual R2.4 (C21, owner D-4).
// Fixed regression example for the CI counterexample of session.model.prop.test.ts (open, then enterField
// incidentTime "OTP 481516"). The model had refused a value holding the mask token; the spec refuses only a
// card-like value or one that masking would change. Typed text is masked first, so the masked text is confirmed
// and the secret digits are never stored.
import { MASK_TOKEN, reduceCase, type MachineConfig } from '@clawback/core';
import { getPack, toMachineConfig } from '@clawback/packs';
import { expect, test } from 'vitest';
import { sessionView, startSession, step, type SessionInit } from './session';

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

test('confirm-flow-silent-drop R1.1: typed "OTP 481516" as incident time is stored masked, never raw', () => {
  const opened = step(startSession(INIT), { type: 'open' }, T0);
  const entered = step(
    opened,
    { type: 'enterField', key: 'incidentTime', value: 'OTP 481516' },
    T0 + 10,
  );
  const masked = `OTP ${MASK_TOKEN}`;
  expect(entered.error).toBeUndefined();
  expect(entered.details.incidentTime).toEqual({ value: masked, status: 'confirmed' });
  expect(entered.log).toHaveLength(2);
  const state = reduceCase(entered.log, CONFIG);
  expect(state.ok).toBe(true);
  if (state.ok) expect(state.value.facts.incident_date).toBe(masked);
  expect(JSON.stringify(entered.log)).not.toContain('481516');
  expect(JSON.stringify(sessionView(entered))).not.toContain('481516');
});

test('confirm-flow-silent-drop R1.1: the same enterField twice adds no second event', () => {
  const opened = step(startSession(INIT), { type: 'open' }, T0);
  const command = { type: 'enterField', key: 'incidentTime', value: 'OTP 481516' } as const;
  const once = step(opened, command, T0 + 10);
  const twice = step(once, command, T0 + 20);
  expect(twice.log).toEqual(once.log);
});
