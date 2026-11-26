// golden-hour-ritual R2.1 to R2.4, R3.1 (task 2.4): the port the AI adapter will implement, a fake for tests,
// and runExtraction. No AI call is made here (D100b: the real adapter lives in apps/web/src/ai/).
// The text is masked first, then cut to 2000 characters, before it reaches the port. Whatever the port answers is
// untrusted: parseProposal accepts only a plain object of known keys with one-line values, else the whole answer
// is dropped and the manual path is used. A proposed value is never confirmed here (R2.2, R3.3).
import { err, maskSensitive, ok, type Result } from '@clawback/core';
import type { Locale } from '@clawback/packs';
import { isCardLike } from './card-like';
import { cutMasked } from './cut-masked';
import { isDetailKey, proposeFields, type DetailKey, type Details } from './details';
import { validationError, type ValidationError } from './ritual-error';

/** The cloud path (after consent): the request limit, unchanged. */
export const EXTRACTION_TIMEOUT_MS = 8000;
/**
 * The on-device path (before consent, and the device-only mode). Owner decision 25 Nov 2026: the Chrome 158 answer
 * was correct but took 11.7 s, so the 8 s limit dropped it (D143 (a), F-071).
 */
export const ON_DEVICE_EXTRACTION_TIMEOUT_MS = 20000;
const MAX_TEXT_LENGTH = 2000;
const MAX_VALUE_LENGTH = 64;
const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;

export interface ExtractionRequest {
  /** Already masked and cut. */
  readonly text: string;
  readonly locale: Locale;
}

export interface ExtractionPort {
  extract(request: ExtractionRequest, signal: AbortSignal): Promise<unknown>;
}

/** `after` returns a function that cancels the call. */
export interface Scheduler {
  after(ms: number, fn: () => void): () => void;
}

export const MANUAL_CODES = [
  'E-AI-TIMEOUT',
  'E-AI-INVALID',
  'E-RATE-LIMIT',
  'E-KILL-SWITCH',
  'E-OFFLINE',
  // T-074, D124 (19 Nov 2026): the on-device model is missing, not supported or still downloading, and the
  // person has not agreed to cloud help yet. The screen offers cloud help with the exact masked text (T-218).
  'E-AI-NO-DEVICE',
] as const;
export type ManualCode = (typeof MANUAL_CODES)[number];

/**
 * The exact text the helper may send: masked first, then cut to 2000 characters (evidence-extractor R5.1). The
 * consent panel shows this same string, so the person sees what would leave the device (D124).
 */
export function textForHelper(text: string): string {
  return cutMasked(maskSensitive(text).text, MAX_TEXT_LENGTH);
}

export type ExtractionOutcome =
  | { readonly kind: 'proposed'; readonly fields: Details }
  | { readonly kind: 'manual'; readonly code: ManualCode };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function isProposable(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length < 1 || value.length > MAX_VALUE_LENGTH || LINE_BREAK.test(value)) return false;
  return !isCardLike(value) && maskSensitive(value).maskedCount === 0;
}

/** Strict check of an untrusted answer. Never throws; one bad part drops the whole answer. */
export function parseProposal(raw: unknown): Result<Details, ValidationError> {
  const bad = (): Result<Details, ValidationError> => err(validationError('proposal'));
  try {
    if (!isPlainObject(raw)) return bad();
    const keys = Object.keys(raw);
    if (keys.length === 0) return bad();
    const picked: Partial<Record<DetailKey, string>> = {};
    for (const key of keys) {
      if (!isDetailKey(key)) return bad();
      const value = raw[key];
      if (!isProposable(value)) return bad();
      picked[key] = value;
    }
    return ok(proposeFields(picked));
  } catch {
    // A getter or proxy in the answer threw: the answer is invalid, and nothing from it is kept.
    return bad();
  }
}

function manualCodeOf(error: unknown): ManualCode {
  try {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      const code: unknown = error.code;
      const found = MANUAL_CODES.find((c) => c === code);
      if (found !== undefined) return found;
    }
  } catch {
    // A getter threw: treated like any unknown error.
  }
  return 'E-AI-INVALID';
}

const manual = (code: ManualCode): ExtractionOutcome => ({ kind: 'manual', code });

function outcomeOf(raw: unknown): ExtractionOutcome {
  const parsed = parseProposal(raw);
  return parsed.ok ? { kind: 'proposed', fields: parsed.value } : manual('E-AI-INVALID');
}

export function runExtraction(
  port: ExtractionPort,
  text: string,
  locale: Locale,
  deps: { readonly scheduler: Scheduler; readonly timeoutMs?: number },
): Promise<ExtractionOutcome> {
  const timeoutMs = deps.timeoutMs ?? EXTRACTION_TIMEOUT_MS;
  const request: ExtractionRequest = {
    text: textForHelper(text),
    locale,
  };
  return new Promise<ExtractionOutcome>((resolve) => {
    const controller = new AbortController();
    let settled = false;
    let cancel: () => void = () => undefined;
    const finish = (outcome: ExtractionOutcome): void => {
      if (settled) return;
      settled = true;
      cancel();
      resolve(outcome);
    };
    cancel = deps.scheduler.after(timeoutMs, () => {
      controller.abort();
      finish(manual('E-AI-TIMEOUT'));
    });

    let pending: Promise<unknown>;
    try {
      pending = Promise.resolve(port.extract(request, controller.signal));
    } catch (error: unknown) {
      finish(manual(manualCodeOf(error)));
      return;
    }
    void pending.then(
      (raw) => {
        finish(outcomeOf(raw));
      },
      (error: unknown) => {
        finish(manual(manualCodeOf(error)));
      },
    );
  });
}

// ---- fake port (tests, demo and the failure drill) ----

export type FakeStep =
  | { readonly kind: 'answer'; readonly value: unknown }
  | { readonly kind: 'reject'; readonly error: unknown }
  | { readonly kind: 'throw'; readonly error: unknown }
  | { readonly kind: 'hold' };

export interface FakePort extends ExtractionPort {
  readonly requests: readonly ExtractionRequest[];
  readonly signals: readonly AbortSignal[];
  /** Answers every call that is being held. */
  release(value: unknown): void;
}

const HOLD: FakeStep = { kind: 'hold' };

/** Scripted answers: call n uses step n; calls past the end repeat the last step; an empty script holds. */
export function createFakePort(script: readonly FakeStep[]): FakePort {
  const requests: ExtractionRequest[] = [];
  const signals: AbortSignal[] = [];
  const holds: ((value: unknown) => void)[] = [];
  return {
    requests,
    signals,
    release(value) {
      for (const resolve of holds.splice(0)) resolve(value);
    },
    extract(request, signal) {
      const index = requests.length;
      requests.push(request);
      signals.push(signal);
      const step = script[Math.min(index, script.length - 1)] ?? HOLD;
      switch (step.kind) {
        case 'answer':
          return Promise.resolve(step.value);
        case 'reject':
          return (async (): Promise<unknown> => {
            await Promise.resolve();
            throw step.error;
          })();
        case 'throw':
          throw step.error;
        case 'hold':
          return new Promise<unknown>((resolve) => {
            holds.push(resolve);
          });
      }
    },
  };
}
