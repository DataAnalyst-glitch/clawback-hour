// golden-hour-ritual R6.1 (task 2.7): the case log is saved to the device after every step and restored on reload.
// The storage is injected, so this file never touches window or localStorage. The stored text is canonical JSON of
// the event log (reference numbers, dates, step states and amount ranges only; safety.md rule 1).
// A failed save keeps the log in memory (the caller holds it). A failed load never deletes the stored text.
// Errors carry a code only. Nothing is logged.
import {
  canonicalJson,
  coreError,
  err,
  ok,
  parseLog,
  type CaseLog,
  type CoreError,
  type Result,
} from '@clawback/core';

export const CASE_STORAGE_KEY = 'clawback.case.v1';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageError {
  readonly code: 'E-STORAGE';
}

export type CaseStoreError = CoreError | StorageError;

const STORAGE_ERROR: StorageError = Object.freeze({ code: 'E-STORAGE' });

export function saveCase(storage: KeyValueStorage, log: CaseLog): Result<true, CaseStoreError> {
  const text = canonicalJson(log);
  if (!text.ok) return err(text.error);
  try {
    storage.setItem(CASE_STORAGE_KEY, text.value);
  } catch {
    // Storage is full or blocked (private mode): E-STORAGE, and the caller keeps the log in memory.
    return err(STORAGE_ERROR);
  }
  return ok<true>(true);
}

// ui-calm-polish R3.4, R3.5: "Start a new case" removes the one case key. Clearing twice equals clearing once.
export function clearCase(storage: KeyValueStorage): Result<true, StorageError> {
  try {
    storage.removeItem(CASE_STORAGE_KEY);
  } catch {
    return err(STORAGE_ERROR);
  }
  return ok<true>(true);
}

export function loadCase(storage: KeyValueStorage): Result<CaseLog, CaseStoreError> {
  let text: string | null;
  try {
    text = storage.getItem(CASE_STORAGE_KEY);
  } catch {
    return err(STORAGE_ERROR);
  }
  if (text === null) return ok([]);

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Not JSON (or too deeply nested). The text is never shown or logged.
    return err(coreError('E-EVENT-INVALID'));
  }
  return parseLog(parsed);
}
