// golden-hour-ritual task 3.2 support (R1.2, design C1): the step to screen table.
import { getPack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { SCREEN_KINDS, screenKindOf } from './step-screens';

test('golden-hour-ritual R1.2: each IN step has the screen the design names', () => {
  const expected: Readonly<Record<string, string>> = {
    tell: 'generic',
    evidence: 'details',
    'call-1930': 'teleprompter',
    'save-ack': 'acknowledgement',
    'bank-block': 'generic',
    'portal-complaint': 'portal',
  };
  const pack = getPack('IN');
  expect(pack.ok).toBe(true);
  const ids = pack.ok ? pack.value.steps.map((s) => s.id) : [];
  expect(ids.sort()).toEqual(Object.keys(expected).sort());
  for (const id of ids) expect(screenKindOf(id), id).toBe(expected[id]);
});

test('golden-hour-ritual R1.2: an unknown or hostile step id uses the generic screen', () => {
  const hostile = [
    '',
    ' ',
    '__proto__',
    'constructor',
    'toString',
    'hasOwnProperty',
    'x'.repeat(10_000),
  ];
  for (const id of [
    ...hostile,
    'confirm',
    '\ud83d\ude00',
    '\u0c30\u0c35\u0c3f',
    'Evidence',
    'evidence ',
  ]) {
    expect(screenKindOf(id), id.slice(0, 20)).toBe('generic');
  }
});

test('golden-hour-ritual R1.2: any id gives one known screen kind', () => {
  fc.assert(
    fc.property(fc.string({ unit: 'binary', maxLength: 80 }), (id) => {
      expect(SCREEN_KINDS).toContain(screenKindOf(id));
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R2.1: the removed confirm step id maps to the generic screen', () => {
  expect(screenKindOf('confirm')).toBe('generic');
  expect(SCREEN_KINDS).not.toContain('confirm');
});
