// hero-path R3.1, R4.5, R5.1, R1.7 (tasks 6.2, 7.2, 8.1): chooseScreen with the card, packet and seal routes.
// app-screen.test.ts is not edited; its 12 rows must still hold when `bound` is left out or false.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   Route = 'gate' | 'check' | 'ritual-start' | 'card' | 'packet' | 'seal'     Screen = 'preview' | 'ritual' | Route
//   chooseScreen({ fullFlow, opened, bound?, route }): Screen
//   Rule: not full flow -> preview. Opened and bound and route is card/packet/seal -> that route.
//         Opened (any other case) -> ritual. Not opened: card/packet/seal fall back to gate; other routes as before.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { chooseScreen, type Route, type Screen } from './app-screen';

const OLD_ROUTES: readonly Route[] = ['gate', 'check', 'ritual-start'];
const CASE_ROUTES: readonly Route[] = ['card', 'packet', 'seal'];
const ALL_ROUTES: readonly Route[] = [...OLD_ROUTES, ...CASE_ROUTES];

// Written out from the rules above, not from the implementation.
function expected(fullFlow: boolean, opened: boolean, bound: boolean, route: Route): Screen {
  if (!fullFlow) return 'preview';
  const caseRoute = CASE_ROUTES.includes(route);
  if (opened) return bound && caseRoute ? route : 'ritual';
  return caseRoute ? 'gate' : route;
}

test('hero-path R3.1: a bound opened case in a full-flow country shows the card, packet and seal routes', () => {
  for (const route of CASE_ROUTES) {
    expect(chooseScreen({ fullFlow: true, opened: true, bound: true, route })).toBe(route);
  }
});

test('hero-path R3.1: an opened case that is not bound never shows card, packet or seal', () => {
  for (const route of CASE_ROUTES) {
    expect(chooseScreen({ fullFlow: true, opened: true, bound: false, route })).toBe('ritual');
    expect(chooseScreen({ fullFlow: true, opened: true, route })).toBe('ritual');
  }
});

test('hero-path R3.1: a case route with no opened case falls back to the Gate', () => {
  for (const route of CASE_ROUTES) {
    expect(chooseScreen({ fullFlow: true, opened: false, bound: false, route })).toBe('gate');
    expect(chooseScreen({ fullFlow: true, opened: false, route })).toBe('gate');
  }
});

test('hero-path R2.4: a preview country always shows the preview, whatever the case routes', () => {
  for (const route of ALL_ROUTES) {
    for (const opened of [true, false]) {
      for (const bound of [true, false]) {
        expect(chooseScreen({ fullFlow: false, opened, bound, route })).toBe('preview');
      }
    }
  }
});

test('hero-path R1.7: the existing rows are unchanged, with bound true, false or left out', () => {
  for (const route of OLD_ROUTES) {
    for (const bound of [true, false]) {
      expect(chooseScreen({ fullFlow: true, opened: true, bound, route })).toBe('ritual');
      expect(chooseScreen({ fullFlow: true, opened: false, bound, route })).toBe(route);
    }
    expect(chooseScreen({ fullFlow: true, opened: true, route })).toBe('ritual');
    expect(chooseScreen({ fullFlow: true, opened: false, route })).toBe(route);
  }
});

test('hero-path R3.1: P-route the table of all 48 input combinations equals the written rules', () => {
  let rows = 0;
  for (const fullFlow of [true, false]) {
    for (const opened of [true, false]) {
      for (const bound of [true, false]) {
        for (const route of ALL_ROUTES) {
          rows += 1;
          expect(
            chooseScreen({ fullFlow, opened, bound, route }),
            `${String(fullFlow)}/${String(opened)}/${String(bound)}/${route}`,
          ).toBe(expected(fullFlow, opened, bound, route));
        }
      }
    }
  }
  expect(rows).toBe(48);
});

test('hero-path R3.1: for any inputs the choice equals the written rules', () => {
  fc.assert(
    fc.property(
      fc.boolean(),
      fc.boolean(),
      fc.boolean(),
      fc.constantFrom(...ALL_ROUTES),
      (fullFlow, opened, bound, route) => {
        expect(chooseScreen({ fullFlow, opened, bound, route })).toBe(
          expected(fullFlow, opened, bound, route),
        );
      },
    ),
    fcConfig(),
  );
});

test('hero-path R1.7: the input is not changed', () => {
  const input = { fullFlow: true, opened: true, bound: true, route: 'seal' } as const;
  const before = structuredClone(input);
  chooseScreen(input);
  expect(input).toEqual(before);
});
