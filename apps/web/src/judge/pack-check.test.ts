// judge-board R4.1 to R4.3 (P5): checkBundledPacks against getPack, the reference. One row per country in the
// order IN, GB, US. A row is ok only when the validator said ok; the rules are listed once each.
import { getPack, type CountryCode } from '@clawback/packs';
import { expect, test } from 'vitest';
import { checkBundledPacks } from './pack-check';

const ORDER: readonly CountryCode[] = ['IN', 'GB', 'US'];

test('judge-board R4.1: one row per bundled country, in the order IN, GB, US', () => {
  expect(checkBundledPacks().map((row) => row.country)).toEqual(ORDER);
});

test('judge-board R4.1: P5 each row ok equals the ok of getPack for that country', () => {
  for (const row of checkBundledPacks()) {
    expect(row.ok, row.country).toBe(getPack(row.country).ok);
  }
});

test('judge-board R4.2: P5 a valid row shows meta.status and no rules', () => {
  for (const row of checkBundledPacks()) {
    const loaded = getPack(row.country);
    if (loaded.ok) {
      expect(row.status, row.country).toBe(loaded.value.meta.status);
      expect(row.rules, row.country).toEqual([]);
    }
  }
});

test('judge-board R4.2: P5 a row that is not valid has no status and the unique issue rules', () => {
  for (const row of checkBundledPacks()) {
    const loaded = getPack(row.country);
    if (!loaded.ok) {
      const unique = [...new Set(loaded.error.map((issue) => issue.rule))];
      expect(row.status, row.country).toBeNull();
      expect(row.rules, row.country).toEqual(unique);
    }
  }
});

test('judge-board R4.2: P5 the rules of every row are listed once each', () => {
  for (const row of checkBundledPacks()) {
    expect(new Set(row.rules).size, row.country).toBe(row.rules.length);
  }
});

test('judge-board R4.3: a row is valid only when the validator said so, and a valid row has a status text', () => {
  for (const row of checkBundledPacks()) {
    if (row.ok) expect(typeof row.status).toBe('string');
    else expect(row.status).toBeNull();
  }
});

test('judge-board R4.5: rows hold codes and counts only, no contact text', () => {
  for (const row of checkBundledPacks()) {
    expect(Object.keys(row).sort()).toEqual(['country', 'ok', 'rules', 'status']);
    for (const rule of row.rules) expect(rule).toMatch(/^[A-Z0-9-]+$/);
  }
});

test('judge-board R4.1: running the check twice gives the same rows', () => {
  expect(checkBundledPacks()).toEqual(checkBundledPacks());
});
