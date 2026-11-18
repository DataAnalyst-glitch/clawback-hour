// evidence-extractor R6.1 to R6.4, R8.2: strict check of the model's answer text. Never throws.
// Not JSON or not a plain object is invalid. Keys outside ALLOWED_KEYS are counted and dropped. A value that
// is not a one-line string of 1 to 64 characters is counted and dropped. Counts only; no text is kept.
import { ALLOWED_KEYS, type AiKey } from './schema';

const MAX_VALUE_LENGTH = 64;
const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;

export type AnswerCheck =
  | { readonly kind: 'invalid' }
  | {
      readonly kind: 'ok';
      readonly fields: Readonly<Partial<Record<AiKey, string>>>;
      readonly unknownKeys: number;
      readonly badValues: number;
    };

const INVALID: AnswerCheck = { kind: 'invalid' };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isAiKey(key: string): key is AiKey {
  return ALLOWED_KEYS.some((allowed) => allowed === key);
}

function isGoodValue(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= MAX_VALUE_LENGTH &&
    !LINE_BREAK.test(value)
  );
}

export function validateAnswer(text: string): AnswerCheck {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Text that is not JSON is the invalid-answer path (E-AI-INVALID is raised by the caller).
    return INVALID;
  }
  if (!isPlainObject(parsed)) return INVALID;
  const fields: Partial<Record<AiKey, string>> = {};
  let unknownKeys = 0;
  let badValues = 0;
  for (const key of Object.keys(parsed)) {
    if (!isAiKey(key)) {
      unknownKeys += 1;
      continue;
    }
    const value = parsed[key];
    if (isGoodValue(value)) {
      fields[key] = value;
    } else {
      badValues += 1;
    }
  }
  return { kind: 'ok', fields, unknownKeys, badValues };
}
