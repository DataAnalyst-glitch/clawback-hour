import { err, ok, type Result } from '@clawback/core';
import type { PackIssue } from './pack-types';

// A `{` must start a complete `{name}` placeholder (letters, digits, underscore).
// The template is scanned once, so braces inside a param value are never expanded again.
const TOKEN = /\{([A-Za-z0-9_]+)\}|\{/g;

/**
 * True when the template holds a `{` that does not start a complete `{name}` placeholder.
 * Uses the same TOKEN as `formatMessage`, so pack validation rejects exactly what the formatter rejects.
 */
export function hasStrayBrace(template: string): boolean {
  for (const m of template.matchAll(TOKEN)) if (m[1] === undefined) return true;
  return false;
}

const bad = (): Result<string, PackIssue> =>
  err({ code: 'GATE-PACK', rule: 'PACK-MSG-2', path: '' });

export function formatMessage(
  template: string,
  params: Readonly<Record<string, string | number>>,
): Result<string, PackIssue> {
  let out = '';
  let last = 0;
  for (const m of template.matchAll(TOKEN)) {
    const name = m[1];
    if (name === undefined || !Object.prototype.hasOwnProperty.call(params, name)) return bad();
    const value = params[name];
    if (value === undefined) return bad();
    out += template.slice(last, m.index) + String(value);
    last = m.index + m[0].length;
  }
  return ok(out + template.slice(last));
}
