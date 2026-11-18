// foundation R13.3, R13.6 (D120, 18 Nov 2026): budgets.json and lighthouserc.json hold the same Lighthouse limits.
// TTI left the Lighthouse score in v10, so `interactiveMs` must not come back into budgets.json.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

type Assertion = readonly [string, Readonly<Record<string, number>>];

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));

const budgets = read('budgets.json') as {
  lighthouse: Readonly<Record<string, number>>;
};
const lhci = read('lighthouserc.json') as {
  ci: { assert: { assertions: Readonly<Record<string, Assertion>> } };
};
const assertions = lhci.ci.assert.assertions;

function limit(id: string, field: 'minScore' | 'maxNumericValue'): [string, number | undefined] {
  const entry = assertions[id];
  return [entry?.[0] ?? 'missing', entry?.[1][field]];
}

test('foundation R13.6: the performance and accessibility scores are the same error gate in both files', () => {
  expect(limit('categories:performance', 'minScore')).toEqual([
    'error',
    budgets.lighthouse['performance'],
  ]);
  expect(limit('categories:accessibility', 'minScore')).toEqual([
    'error',
    budgets.lighthouse['accessibility'],
  ]);
});

test('foundation R13.6: LCP, TBT and CLS are the same error gate in both files', () => {
  expect(budgets.lighthouse).toMatchObject({ lcpMs: 2500, tbtMs: 200, cls: 0.1 });
  expect(limit('largest-contentful-paint', 'maxNumericValue')).toEqual([
    'error',
    budgets.lighthouse['lcpMs'],
  ]);
  expect(limit('total-blocking-time', 'maxNumericValue')).toEqual([
    'error',
    budgets.lighthouse['tbtMs'],
  ]);
  expect(limit('cumulative-layout-shift', 'maxNumericValue')).toEqual([
    'error',
    budgets.lighthouse['cls'],
  ]);
});

test('foundation R13.3: interactiveMs is not in budgets.json, and interactive is only a warning', () => {
  expect(Object.hasOwn(budgets.lighthouse, 'interactiveMs')).toBe(false);
  expect(limit('interactive', 'maxNumericValue')).toEqual(['warn', 5000]);
});
