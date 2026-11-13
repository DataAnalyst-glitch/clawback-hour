// Deterministic JSON (foundation R7.5): keys sorted by UTF-16 code unit order, no whitespace.
// Anything that is not plain JSON returns E-EVENT-INVALID. The error never repeats input text.
import { coreError, type CoreError } from './core-error';
import { err, ok, type Result } from './result';

const INVALID = coreError('E-EVENT-INVALID');

/** Thrown internally only; caught at the boundary and turned into a Result. */
class NotJson extends Error {}

function isPlainObject(v: object): boolean {
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/** Nesting limit. Deeper input is rejected before the call stack can overflow (R14.1). */
const MAX_DEPTH = 128;

function write(value: unknown, ancestors: Set<object>): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'boolean':
      return value ? 'true' : 'false';
    case 'string':
      return JSON.stringify(value);
    case 'number':
      if (!Number.isFinite(value)) throw new NotJson();
      return JSON.stringify(value);
    case 'object':
      break;
    default:
      throw new NotJson(); // undefined, function, symbol, bigint
  }
  if (ancestors.size >= MAX_DEPTH) throw new NotJson(); // too deep
  if (ancestors.has(value)) throw new NotJson(); // cycle
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      const items: string[] = [];
      for (let i = 0; i < value.length; i += 1) {
        if (!Object.hasOwn(value, i)) throw new NotJson(); // sparse array
        items.push(write((value as unknown[])[i], ancestors));
      }
      return `[${items.join(',')}]`;
    }
    if (!isPlainObject(value) || Object.getOwnPropertySymbols(value).length > 0) {
      throw new NotJson();
    }
    const record = value as Record<string, unknown>;
    const parts = Object.keys(record)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${write(record[k], ancestors)}`);
    return `{${parts.join(',')}}`;
  } finally {
    ancestors.delete(value);
  }
}

export function canonicalJson(value: unknown): Result<string, CoreError> {
  try {
    return ok(write(value, new Set()));
  } catch (e) {
    if (e instanceof NotJson) return err(INVALID);
    throw e; // not an expected failure: let it surface
  }
}
