// hero-path R1.7, R2.3, R2.4 (task 2.2): which screen shows, from three inputs.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { chooseScreen, type Route, type Screen } from './app-screen';

const ROUTES: readonly Route[] = ['gate', 'check', 'ritual-start'];

interface Row {
  readonly fullFlow: boolean;
  readonly opened: boolean;
  readonly route: Route;
  readonly screen: Screen;
}

// Written out by hand from the rules: fullFlow false is preview; else opened is ritual; else the route.
const TABLE: readonly Row[] = [
  { fullFlow: false, opened: false, route: 'gate', screen: 'preview' },
  { fullFlow: false, opened: false, route: 'check', screen: 'preview' },
  { fullFlow: false, opened: false, route: 'ritual-start', screen: 'preview' },
  { fullFlow: false, opened: true, route: 'gate', screen: 'preview' },
  { fullFlow: false, opened: true, route: 'check', screen: 'preview' },
  { fullFlow: false, opened: true, route: 'ritual-start', screen: 'preview' },
  { fullFlow: true, opened: true, route: 'gate', screen: 'ritual' },
  { fullFlow: true, opened: true, route: 'check', screen: 'ritual' },
  { fullFlow: true, opened: true, route: 'ritual-start', screen: 'ritual' },
  { fullFlow: true, opened: false, route: 'gate', screen: 'gate' },
  { fullFlow: true, opened: false, route: 'check', screen: 'check' },
  { fullFlow: true, opened: false, route: 'ritual-start', screen: 'ritual-start' },
];

test('hero-path R1.7: the table covers all 12 input combinations', () => {
  expect(TABLE).toHaveLength(12);
  const keys = new Set(TABLE.map((r) => `${String(r.fullFlow)}/${String(r.opened)}/${r.route}`));
  expect(keys.size).toBe(12);
});

test.each(TABLE)(
  'hero-path R1.7 R2.3 R2.4: fullFlow $fullFlow, opened $opened, route $route gives $screen',
  ({ fullFlow, opened, route, screen }) => {
    expect(chooseScreen({ fullFlow, opened, route })).toBe(screen);
  },
);

test('hero-path R1.7: an opened case in a full-flow country never shows a gate screen', () => {
  fc.assert(
    fc.property(fc.constantFrom(...ROUTES), (route) => {
      expect(chooseScreen({ fullFlow: true, opened: true, route })).toBe('ritual');
    }),
    fcConfig(),
  );
});

test('hero-path R2.4: a preview country always shows the preview', () => {
  fc.assert(
    fc.property(fc.boolean(), fc.constantFrom(...ROUTES), (opened, route) => {
      expect(chooseScreen({ fullFlow: false, opened, route })).toBe('preview');
    }),
    fcConfig(),
  );
});

test('hero-path R2.3: a full-flow country with no opened case shows the screen of its route', () => {
  fc.assert(
    fc.property(fc.constantFrom(...ROUTES), (route) => {
      expect(chooseScreen({ fullFlow: true, opened: false, route })).toBe(route);
    }),
    fcConfig(),
  );
});

test('hero-path R1.7: the input is not changed', () => {
  const input = { fullFlow: true, opened: false, route: 'check' } as const;
  const before = structuredClone(input);
  chooseScreen(input);
  expect(input).toEqual(before);
});
