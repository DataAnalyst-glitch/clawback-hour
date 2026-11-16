// hero-path R2.1, R2.2 (task 2.2): the picker options and which of them are full flow.
import { listCountries } from '@clawback/packs';
import { expect, test } from 'vitest';
import { countryOptions } from './country-list';

test('hero-path R2.1: the options are IN, GB, US, in this order, India first', () => {
  expect(countryOptions().map((o) => o.code)).toEqual(['IN', 'GB', 'US']);
});

test('hero-path R2.2: India is full flow, the United Kingdom and United States are not', () => {
  const byCode = new Map(countryOptions().map((o) => [o.code, o.full]));
  expect(byCode.get('IN')).toBe(true);
  expect(byCode.get('GB')).toBe(false);
  expect(byCode.get('US')).toBe(false);
});

test('hero-path R2.2: the full options are exactly the codes in listCountries()', () => {
  const full = countryOptions()
    .filter((o) => o.full)
    .map((o) => o.code)
    .sort();
  expect(full).toEqual([...listCountries()].sort());
});

test('hero-path R2.1: each call gives the same options', () => {
  expect(countryOptions()).toEqual(countryOptions());
});
