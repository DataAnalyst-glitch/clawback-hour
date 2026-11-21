// golden-hour-ritual task 2.7 (P15, R6.1): saving and loading the case log through an injected storage.
// API followed (design.md "Case store"): KeyValueStorage { getItem(key): string | null; setItem(key, value): void };
// saveCase(storage, log): Result<true, CaseStoreError>; loadCase(storage): Result<CaseLog, CaseStoreError>;
// CaseStoreError is a CoreError or { code: 'E-STORAGE' }; CASE_STORAGE_KEY names the one key used.
// Assumptions (design is silent), reported to the owner:
//  - a saved log is read back equal (toEqual) to the log that was saved, for 0 to 7 events;
//  - a storage whose getItem throws gives E-STORAGE on load;
//  - text that is not JSON gives E-EVENT-INVALID (a parse error never shows the text);
//  - no function removes or rewrites stored text on a failed load (the interface has no removeItem).
// The log fixtures are made with the real applyAction on the IN pack config; the pack files are never changed.
import {
  applyAction,
  canonicalJson,
  type CaseLog,
  type EventDraft,
  type MachineConfig,
} from '@clawback/core';
import { getPack, toMachineConfig } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CASE_STORAGE_KEY, loadCase, saveCase, type KeyValueStorage } from './case-store';

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const machine = toMachineConfig(pack.value);
if (!machine.ok) throw new Error('IN machine config must build for these tests');
const CONFIG: MachineConfig = machine.value;

const START = 1_700_000_000_000;

function buildLog(stepCount: number, facts: readonly string[]): CaseLog {
  let log: CaseLog = [];
  let at = START;
  const apply = (draft: EventDraft): void => {
    const next = applyAction(log, draft, at, CONFIG);
    if (!next.ok) throw new Error(`fixture failed: ${next.error.code}`);
    log = next.value;
    at += 1;
  };
  apply({
    id: 'open-1',
    type: 'CASE_OPENED',
    payload: { country: 'IN', packVersion: '0.2.0-draft' },
  });
  for (const step of CONFIG.steps.slice(0, stepCount)) {
    apply({ id: `step-${step.id}`, type: 'STEP_COMPLETED', payload: { stepId: step.id } });
  }
  facts.forEach((value, i) => {
    apply({
      id: `fact-${String(100 + i)}`,
      type: 'FACT_CONFIRMED',
      payload: { key: 'utr', value },
    });
  });
  return log;
}

function memoryStorage(initial?: string): {
  readonly storage: KeyValueStorage;
  readonly map: Map<string, string>;
} {
  const map = new Map<string, string>();
  if (initial !== undefined) map.set(CASE_STORAGE_KEY, initial);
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

const ERRORS_FROM_LOAD = ['E-CHAIN-BROKEN', 'E-EVENT-INVALID'];

test('golden-hour-ritual R6.1 P15: a saved log is loaded back equal, for 0 to 7 steps', () => {
  for (let steps = 0; steps <= CONFIG.steps.length; steps += 1) {
    const log = buildLog(steps, steps % 2 === 0 ? [] : ['123456789012']);
    const before = structuredClone(log);
    const { storage } = memoryStorage();
    const saved = saveCase(storage, log);
    expect(saved.ok).toBe(true);
    const loaded = loadCase(storage);
    expect(loaded).toEqual({ ok: true, value: log });
    expect(log).toEqual(before);
  }
});

test('golden-hour-ritual R6.1 P15: for any step count and facts, save then load gives the same log', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: CONFIG.steps.length }),
      fc.array(fc.stringMatching(/^[0-9A-Za-z]{1,20}$/), { maxLength: 4 }),
      (steps, facts) => {
        const log = buildLog(steps, facts);
        const { storage } = memoryStorage();
        expect(saveCase(storage, log).ok).toBe(true);
        expect(loadCase(storage)).toEqual({ ok: true, value: log });
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R6.1: an empty log is saved and loaded, and a missing key is an empty log', () => {
  const { storage, map } = memoryStorage();
  expect(loadCase(storage)).toEqual({ ok: true, value: [] });
  expect(saveCase(storage, []).ok).toBe(true);
  expect(map.has(CASE_STORAGE_KEY)).toBe(true);
  expect(loadCase(storage)).toEqual({ ok: true, value: [] });
});

test('golden-hour-ritual R6.1 P15: saving twice writes the same text, under the one key', () => {
  const log = buildLog(3, ['123456789012']);
  const { storage, map } = memoryStorage();
  saveCase(storage, log);
  const first = map.get(CASE_STORAGE_KEY);
  saveCase(storage, log);
  expect(map.get(CASE_STORAGE_KEY)).toBe(first);
  expect([...map.keys()]).toEqual([CASE_STORAGE_KEY]);
  const text = canonicalJson(log);
  expect(text.ok && text.value === first).toBe(true);
});

const THROWN: readonly unknown[] = [
  new Error('quota'),
  new DOMException('full', 'QuotaExceededError'),
  'full',
  null,
  undefined,
  0,
  NaN,
  { code: 22 },
];

test('golden-hour-ritual R6.1 P15: a storage that throws on save gives E-STORAGE, no throw, log unchanged', () => {
  const log = buildLog(2, []);
  const before = structuredClone(log);
  for (const thrown of THROWN) {
    const storage: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw thrown;
      },
      removeItem: () => undefined,
    };
    const saved = saveCase(storage, log);
    expect(saved).toEqual({ ok: false, error: { code: 'E-STORAGE' } });
    expect(log).toEqual(before);
  }
});

test('golden-hour-ritual R6.1 P15: a storage that throws on read gives E-STORAGE on load', () => {
  for (const thrown of THROWN) {
    const storage: KeyValueStorage = {
      getItem: () => {
        throw thrown;
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    expect(loadCase(storage)).toEqual({ ok: false, error: { code: 'E-STORAGE' } });
  }
});

const BROKEN_TEXTS: readonly string[] = [
  '',
  ' ',
  'not json',
  '{',
  'null',
  'true',
  '0',
  '"[]"',
  '{}',
  '{"a":1}',
  '[1]',
  '[null]',
  '[[]]',
  '[{}]',
  '[{"__proto__":{"seq":0}}]',
  '[{"constructor":{"seq":0}}]',
  '\ud83d\ude00',
  'x'.repeat(100_000),
  '['.repeat(100_000),
];

test('golden-hour-ritual R6.1 P15: broken text gives a core error code, no throw, and the text stays stored', () => {
  for (const text of BROKEN_TEXTS) {
    const { storage, map } = memoryStorage(text);
    const loaded = loadCase(storage);
    expect(loaded.ok, text.slice(0, 20)).toBe(false);
    if (!loaded.ok) {
      expect(ERRORS_FROM_LOAD).toContain(loaded.error.code);
      expect(Object.keys(loaded.error).every((k) => ['code', 'index', 'path'].includes(k))).toBe(
        true,
      );
    }
    expect(map.get(CASE_STORAGE_KEY)).toBe(text);
  }
}, 60_000);

test('golden-hour-ritual R6.1 P15: a tampered log is refused with E-CHAIN-BROKEN, and stays stored', () => {
  const log = buildLog(4, ['123456789012']);
  const tampers: readonly ((copy: unknown[]) => void)[] = [
    (copy) => {
      copy.reverse();
    },
    (copy) => {
      copy.splice(1, 1);
    },
    (copy) => {
      copy.push(structuredClone(copy[1]));
    },
    (copy) => {
      const e = copy[2] as { payload: { stepId: string } };
      e.payload.stepId = 'portal-complaint';
    },
    (copy) => {
      const e = copy[0] as { at: number };
      e.at += 1;
    },
  ];
  for (const tamper of tampers) {
    const copy: unknown[] = structuredClone([...log]);
    tamper(copy);
    const text = JSON.stringify(copy);
    const { storage, map } = memoryStorage(text);
    const loaded = loadCase(storage);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(ERRORS_FROM_LOAD).toContain(loaded.error.code);
    expect(map.get(CASE_STORAGE_KEY)).toBe(text);
  }
});

test('golden-hour-ritual R6.1: loading any stored text never throws and never changes the storage', () => {
  fc.assert(
    fc.property(
      fc.oneof(fc.string({ unit: 'binary', maxLength: 300 }), fc.json({ maxDepth: 4 })),
      (text) => {
        const { storage, map } = memoryStorage(text);
        const loaded = loadCase(storage);
        if (!loaded.ok) expect(ERRORS_FROM_LOAD).toContain(loaded.error.code);
        expect(map.get(CASE_STORAGE_KEY)).toBe(text);
        expect(map.size).toBe(1);
      },
    ),
    fcConfig(),
  );
});
