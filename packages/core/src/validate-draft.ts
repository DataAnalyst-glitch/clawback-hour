// Strict draft validation (foundation R8.1, R8.7, R9.3). Unknown keys, wrong types and bad values
// return E-EVENT-INVALID. The error path names only known fields and never repeats input text.
import {
  CLOSE_REASONS,
  COUNTRIES,
  EVENT_TYPES,
  FACT_KEYS,
  type EventDraft,
  type EventType,
} from './case-event';
import { coreError, type CoreError } from './core-error';
import { err, ok, type Result } from './result';

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const SLUG = /^[a-z0-9.-]{1,48}$/;
const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;

type Rule = (v: unknown) => boolean;

const oneOf =
  (set: readonly string[]): Rule =>
  (v) =>
    typeof v === 'string' && set.includes(v);
const textLen =
  (min: number, max: number): Rule =>
  (v) =>
    typeof v === 'string' && v.length >= min && v.length <= max;
const slug: Rule = (v) => typeof v === 'string' && SLUG.test(v);
const singleLine: Rule = (v) => textLen(1, 64)(v) && !LINE_BREAK.test(v as string);
const safeNat: Rule = (v) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

const PAYLOAD_RULES: { readonly [T in EventType]: Readonly<Record<string, Rule>> } = {
  CASE_OPENED: { country: oneOf(COUNTRIES), packVersion: textLen(1, 32) },
  STEP_COMPLETED: { stepId: slug },
  FACT_CONFIRMED: { key: oneOf(FACT_KEYS), value: singleLine },
  DEADLINE_SET: { deadlineId: slug, dueAt: safeNat },
  TRACKING_STARTED: {},
  CASE_CLOSED: { reason: oneOf(CLOSE_REASONS) },
};

const DRAFT_KEYS = ['id', 'type', 'payload'];

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return (
    (proto === Object.prototype || proto === null) && Object.getOwnPropertySymbols(v).length === 0
  );
}

const invalid = (path: string): Result<never, CoreError> =>
  err(coreError('E-EVENT-INVALID', { path }));

function isEventType(v: unknown): v is EventType {
  return typeof v === 'string' && (EVENT_TYPES as readonly string[]).includes(v);
}

/** Validates untrusted input as an EventDraft and returns a fresh copy of it. */
export function validateDraft(input: unknown): Result<EventDraft, CoreError> {
  if (!isPlainObject(input)) return invalid('');
  for (const key of Object.keys(input)) if (!DRAFT_KEYS.includes(key)) return invalid('');

  const { id, type, payload } = input;
  if (typeof id !== 'string' || !ID.test(id)) return invalid('id');
  if (!isEventType(type)) return invalid('type');
  if (!isPlainObject(payload)) return invalid('payload');

  const rules = PAYLOAD_RULES[type];
  for (const key of Object.keys(payload)) if (!Object.hasOwn(rules, key)) return invalid('payload');
  const copy: Record<string, unknown> = {};
  for (const [key, rule] of Object.entries(rules)) {
    if (!Object.hasOwn(payload, key)) return invalid(`payload.${key}`);
    const value = payload[key];
    if (!rule(value)) return invalid(`payload.${key}`);
    copy[key] = value;
  }
  // The rules above check every field of PayloadByType[type], so this shape is an EventDraft.
  return ok({ id, type, payload: copy } as unknown as EventDraft);
}
