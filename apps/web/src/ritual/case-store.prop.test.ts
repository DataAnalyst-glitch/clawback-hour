// ui-calm-polish task 1.3 (R3.5, Property 4): clearing the stored case.
// API followed (design.md Component 3): KeyValueStorage gains removeItem(key): void;
// clearCase(storage): Result<true, StorageError>. A throw from removeItem maps to { code: 'E-STORAGE' } and nothing else.
// Expected RED until task 3.3: clearCase is not exported yet and KeyValueStorage has no removeItem.
// The log fixtures use the real applyAction on the IN pack config. Edge values (factory-line gate 2) are mixed into
// the fact values and the unrelated storage keys; a fact value the core refuses is skipped with fc.pre, not faked.
import { applyAction, type CaseLog, type EventDraft, type MachineConfig } from '@clawback/core';
import { getPack, toMachineConfig } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import {
  CASE_STORAGE_KEY,
  clearCase,
  loadCase,
  saveCase,
  type KeyValueStorage,
} from './case-store';

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const machine = toMachineConfig(pack.value);
if (!machine.ok) throw new Error('IN machine config must build for these tests');
const CONFIG: MachineConfig = machine.value;
const START = 1_700_000_000_000;

function buildLog(stepCount: number, facts: readonly string[]): CaseLog | null {
  let log: CaseLog = [];
  let at = START;
  const apply = (draft: EventDraft): boolean => {
    const next = applyAction(log, draft, at, CONFIG);
    if (!next.ok) return false;
    log = next.value;
    at += 1;
    return true;
  };
  if (
    !apply({
      id: 'open-1',
      type: 'CASE_OPENED',
      payload: { country: 'IN', packVersion: '0.2.0-draft' },
    })
  ) {
    return null;
  }
  for (const s of CONFIG.steps.slice(0, stepCount)) {
    if (!apply({ id: `step-${s.id}`, type: 'STEP_COMPLETED', payload: { stepId: s.id } }))
      return null;
  }
  for (const [i, value] of facts.entries()) {
    if (
      !apply({
        id: `fact-${String(100 + i)}`,
        type: 'FACT_CONFIRMED',
        payload: { key: 'utr', value },
      })
    ) {
      return null;
    }
  }
  return log;
}

function memoryStorage(): { readonly storage: KeyValueStorage; readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    storage: {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => {
        map.set(key, value);
      },
      removeItem: (key) => {
        map.delete(key);
      },
    },
  };
}

const EDGE_TEXT: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  'x'.repeat(5000),
  'தெలుగు 🕯️ ✓',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '[]',
  '[[[[]]]]',
  '{}',
];

const factValue = fc.oneof(
  fc.constantFrom(...EDGE_TEXT),
  fc.stringMatching(/^[0-9A-Za-z]{1,20}$/),
  fc.string({ unit: 'binary', maxLength: 40 }),
);
const otherKey = fc.oneof(
  fc.constantFrom('__proto__', 'constructor', '', 'clawback.prefs.v1', 'x'.repeat(300), '🕯️'),
  fc.string({ maxLength: 20 }),
);

const THROWN: readonly unknown[] = [
  new Error('blocked'),
  new DOMException('blocked', 'SecurityError'),
  'blocked',
  null,
  undefined,
  0,
  -0,
  NaN,
  Infinity,
  '',
  { code: 18 },
  [],
];

test('ui-calm-polish R3.5 Property 4: save, clearCase, loadCase gives an empty log, other keys stay', () => {
  // Feature: ui-calm-polish, Property 4: Clearing the case leaves an empty stored case, and clearing twice equals clearing once
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: CONFIG.steps.length }),
      fc.array(factValue, { maxLength: 3 }),
      fc.dictionary(otherKey, fc.string({ maxLength: 30 }), { maxKeys: 4 }),
      (steps, facts, others) => {
        const log = buildLog(steps, facts);
        fc.pre(log !== null);
        const { storage, map } = memoryStorage();
        for (const [key, value] of Object.entries(others)) {
          if (key !== CASE_STORAGE_KEY) map.set(key, value);
        }
        const kept = new Map(map);
        expect(saveCase(storage, log).ok).toBe(true);
        expect(map.has(CASE_STORAGE_KEY)).toBe(true);

        expect(clearCase(storage)).toEqual({ ok: true, value: true });
        expect(loadCase(storage)).toEqual({ ok: true, value: [] });
        expect(map.has(CASE_STORAGE_KEY)).toBe(false);
        expect(map).toEqual(kept);
      },
    ),
    fcConfig(),
  );
});

test('ui-calm-polish R3.5 Property 4: a second clearCase equals the first and leaves the storage as it was', () => {
  // Feature: ui-calm-polish, Property 4: Clearing the case leaves an empty stored case, and clearing twice equals clearing once
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: CONFIG.steps.length }),
      fc.array(factValue, { maxLength: 2 }),
      fc.boolean(),
      (steps, facts, saveFirst) => {
        const log = buildLog(steps, facts);
        fc.pre(log !== null);
        const { storage, map } = memoryStorage();
        if (saveFirst) saveCase(storage, log);
        const first = clearCase(storage);
        const afterFirst = new Map(map);
        const second = clearCase(storage);
        expect(second).toEqual(first);
        expect(second).toEqual({ ok: true, value: true });
        expect(map).toEqual(afterFirst);
        expect(loadCase(storage)).toEqual({ ok: true, value: [] });
      },
    ),
    fcConfig(),
  );
});

test('ui-calm-polish R3.5 Property 4: a removeItem that throws any value gives E-STORAGE and nothing else', () => {
  // Feature: ui-calm-polish, Property 4: Clearing the case leaves an empty stored case, and clearing twice equals clearing once
  const thrown = fc.oneof(fc.constantFrom(...THROWN), fc.string(), fc.double(), fc.anything());
  fc.assert(
    fc.property(thrown, (value) => {
      const storage: KeyValueStorage = {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => {
          // The browser may throw any value; the cast only satisfies the lint rule for thrown types.
          throw value as Error;
        },
      };
      let result: ReturnType<typeof clearCase> | undefined;
      expect(() => {
        result = clearCase(storage);
      }).not.toThrow();
      expect(result).toEqual({ ok: false, error: { code: 'E-STORAGE' } });
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R3.5: clearCase removes only the one case key, and an empty storage is already clear', () => {
  const removed: string[] = [];
  const storage: KeyValueStorage = {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: (key) => {
      removed.push(key);
    },
  };
  expect(clearCase(storage)).toEqual({ ok: true, value: true });
  expect(removed).toEqual([CASE_STORAGE_KEY]);
});

test('ui-calm-polish R3.5: pinned examples, an unreadable stored text is cleared too', () => {
  for (const text of ['', 'not json', '{', '[null]', '__proto__', 'x'.repeat(5000)]) {
    const { storage, map } = memoryStorage();
    map.set(CASE_STORAGE_KEY, text);
    expect(clearCase(storage)).toEqual({ ok: true, value: true });
    expect(loadCase(storage)).toEqual({ ok: true, value: [] });
  }
});
