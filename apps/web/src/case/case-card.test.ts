// hero-path R3.2, R3.3 (task 6.1): cardView and incidentDateOf. Pure. No clock; the date is an argument.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   cardView({ pack, nextStepId: string | null, incidentDate: string | null, locale })
//     -> { next: { kind: 'step'; id; titleKey } | { kind: 'none' }, rows: readonly DeadlineRow[] }
//   incidentDateOf(details: Details): string | null   (a confirmed incidentTime that is a real YYYY-MM-DD)
import { getPack, type Pack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import type { Details } from '../ritual/details';
import { cardView, incidentDateOf } from './case-card';
import { deadlineRows } from './deadline-rows';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

test('hero-path R3.2: the next step is the pack step with its title key', () => {
  const view = cardView({
    pack: INDIA,
    nextStepId: 'portal-complaint',
    incidentDate: null,
    locale: 'en',
  });
  expect(view.next).toEqual({
    kind: 'step',
    id: 'portal-complaint',
    titleKey: 'ritual.step.portal.title',
  });
});

test('hero-path R3.2: no next step gives none', () => {
  const view = cardView({ pack: INDIA, nextStepId: null, incidentDate: null, locale: 'en' });
  expect(view.next).toEqual({ kind: 'none' });
});

test('hero-path R3.2: an id that is not a pack step gives none, never a made-up step', () => {
  for (const id of ['', '__proto__', 'constructor', 'toString', '\u{1F680}', 'q'.repeat(100_000)]) {
    const view = cardView({ pack: INDIA, nextStepId: id, incidentDate: null, locale: 'en' });
    expect(view.next, id.slice(0, 12)).toEqual({ kind: 'none' });
  }
});

test('hero-path R3.2: P3 the next step is a step iff the pack has an own step with that id', () => {
  const ids = INDIA.steps.map((s) => s.id);
  const arbitraryId = fc.oneof(
    fc.constantFrom(...ids),
    fc.string({ maxLength: 20 }),
    fc.constantFrom('', '__proto__', 'constructor', '\u{1F680}'),
  );
  fc.assert(
    fc.property(arbitraryId, (id) => {
      const view = cardView({ pack: INDIA, nextStepId: id, incidentDate: null, locale: 'en' });
      const step = INDIA.steps.find((s) => s.id === id);
      if (step === undefined) expect(view.next).toEqual({ kind: 'none' });
      else expect(view.next).toEqual({ kind: 'step', id: step.id, titleKey: step.titleKey });
    }),
    fcConfig(),
  );
});

test('hero-path R3.3: the rows are the deadline rows of the same pack, date and language', () => {
  for (const locale of ['en', 'te'] as const) {
    for (const date of [null, '2026-11-06', 'not a date']) {
      const view = cardView({ pack: INDIA, nextStepId: null, incidentDate: date, locale });
      expect(view.rows).toEqual(deadlineRows(INDIA, date, locale));
    }
  }
});

test('hero-path R3.3: the pack is not changed', () => {
  const before = structuredClone(INDIA);
  cardView({ pack: INDIA, nextStepId: 'tell', incidentDate: '2026-11-06', locale: 'en' });
  expect(INDIA).toEqual(before);
});

// incidentDateOf
test('hero-path R3.3: a confirmed ISO incident date is used', () => {
  const details: Details = { incidentTime: { value: '2026-11-06', status: 'confirmed' } };
  expect(incidentDateOf(details)).toBe('2026-11-06');
});

test('hero-path R3.3: a date that is only proposed or edited is not used (unknown is not today)', () => {
  expect(incidentDateOf({ incidentTime: { value: '2026-11-06', status: 'proposed' } })).toBeNull();
  expect(incidentDateOf({ incidentTime: { value: '2026-11-06', status: 'edited' } })).toBeNull();
  expect(incidentDateOf({})).toBeNull();
});

test('hero-path R3.3: a confirmed value that is not a real YYYY-MM-DD date gives null', () => {
  for (const value of [
    '',
    'yesterday',
    '2026-02-30',
    '06-11-2026',
    '2026-11-06 10:00',
    '\u{1F680}',
    '__proto__',
    'x'.repeat(64),
  ]) {
    expect(incidentDateOf({ incidentTime: { value, status: 'confirmed' } }), value).toBeNull();
  }
});

test('hero-path R3.3: inherited keys never count as an incident date', () => {
  const inherited = Object.create({
    incidentTime: { value: '2026-11-06', status: 'confirmed' },
  }) as Details;
  expect(incidentDateOf(inherited)).toBeNull();
});
