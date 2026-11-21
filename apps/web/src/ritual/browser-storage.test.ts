// golden-hour-ritual task 3.3 support (R6.1, reliability rule 2): the browser storage adapter.
// Real saveCase and loadCase are used, with a stand-in host (the web test project has no DOM).
import { applyAction, type CaseLog } from '@clawback/core';
import { getPack, toMachineConfig } from '@clawback/packs';
import { expect, test } from 'vitest';
import { browserStorage, type StorageHost } from './browser-storage';
import { loadCase, saveCase } from './case-store';

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const machine = toMachineConfig(pack.value);
if (!machine.ok) throw new Error('IN machine config must build for these tests');

const CONFIG = machine.value;

function oneEventLog(): CaseLog {
  const opened = applyAction(
    [],
    { id: 'open-1', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '0.2.0-draft' } },
    1_700_000_000_000,
    CONFIG,
  );
  if (!opened.ok) throw new Error('fixture failed');
  return opened.value;
}

function memoryHost(): StorageHost {
  const map = new Map<string, string>();
  return {
    localStorage: {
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

test('golden-hour-ritual R6.1: a log saved through the adapter is loaded back equal', () => {
  const storage = browserStorage(memoryHost());
  const log = oneEventLog();
  expect(saveCase(storage, log).ok).toBe(true);
  expect(loadCase(storage)).toEqual({ ok: true, value: log });
});

test('golden-hour-ritual R6.1: a host whose storage cannot be reached gives E-STORAGE, not a throw', () => {
  const blocked: StorageHost = {
    get localStorage(): StorageHost['localStorage'] {
      throw new DOMException('blocked', 'SecurityError');
    },
  };
  const storage = browserStorage(blocked);
  expect(saveCase(storage, oneEventLog())).toEqual({ ok: false, error: { code: 'E-STORAGE' } });
  expect(loadCase(storage)).toEqual({ ok: false, error: { code: 'E-STORAGE' } });
});

test('golden-hour-ritual R6.1: a full storage gives E-STORAGE on save', () => {
  const full: StorageHost = {
    localStorage: {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
      removeItem: () => undefined,
    },
  };
  expect(saveCase(browserStorage(full), oneEventLog())).toEqual({
    ok: false,
    error: { code: 'E-STORAGE' },
  });
});
