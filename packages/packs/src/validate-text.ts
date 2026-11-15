import { hasStrayBrace } from './format-message';
import type { CountryCode, Locale, PackIssue } from './pack-types';
import { REQUIRED_LOCALES } from './validate-meta';
import {
  hasUnknownKey,
  isNonEmptyString,
  isRecord,
  isSlug,
  issue,
  own,
  validateSource,
} from './validate-source';

const LOCALES: readonly Locale[] = ['en', 'te', 'hi'];

function isLocale(v: unknown): v is Locale {
  return v === 'en' || v === 'te' || v === 'hi';
}

function isCountry(v: unknown): v is CountryCode {
  return v === 'IN' || v === 'US' || v === 'GB';
}

function arrayAt(rec: Readonly<Record<string, unknown>>, key: string): readonly unknown[] {
  const v: unknown = own(rec, key);
  return Array.isArray(v) ? v : [];
}

/** Locales a pack must carry. Falls back to `en` when the country is not usable (PACK-META-1 reports that). */
function requiredLocalesOf(pack: Readonly<Record<string, unknown>>): readonly Locale[] {
  const meta = own(pack, 'meta');
  const country = isRecord(meta) ? own(meta, 'country') : undefined;
  return isCountry(country) ? REQUIRED_LOCALES[country] : ['en'];
}

// ---------------------------------------------------------------------------
// Reference formats: PACK-REF-1 to PACK-REF-3
// ---------------------------------------------------------------------------

const REF_KEYS: readonly string[] = ['mode', 'label', 'pattern', 'minLen', 'maxLen'];
const REF_RANGES: readonly string[] = ['0-9', 'A-Z', 'a-z'];
const COUNT = /^[0-9]{1,3}$/;

interface ParsedPattern {
  readonly hasDigits: boolean;
  readonly min: number;
  readonly max: number;
}

/**
 * Hand parser for the one allowed grammar: ^[CLASS]{n}$ or ^[CLASS]{min,max}$.
 * CLASS is made of 0-9, A-Z, a-z (each at most once), one space, and a hyphen that is last.
 * No pack string is ever given to a regex engine as a pattern.
 */
function parseRefPattern(p: string): ParsedPattern | null {
  if (!p.startsWith('^[') || !p.endsWith('}$')) return null;
  const close = p.indexOf(']', 2);
  if (close < 3) return null;
  const cls = p.slice(2, close);
  const tail = p.slice(close + 1);
  if (!tail.startsWith('{')) return null;
  const inner = tail.slice(1, -2);

  const used = new Set<string>();
  let pos = 0;
  while (pos < cls.length) {
    const range = REF_RANGES.find((r) => cls.startsWith(r, pos));
    if (range !== undefined && !used.has(range)) {
      used.add(range);
      pos += 3;
    } else if (cls.charAt(pos) === ' ' && !used.has(' ')) {
      used.add(' ');
      pos += 1;
    } else if (cls.charAt(pos) === '-' && pos === cls.length - 1 && !used.has('-')) {
      pos += 1;
    } else {
      return null;
    }
  }

  const parts = inner.split(',');
  const first = parts[0];
  const second = parts[1];
  if (parts.length > 2 || first === undefined || !COUNT.test(first)) return null;
  if (second !== undefined && !COUNT.test(second)) return null;
  const min = Number(first);
  const max = second === undefined ? min : Number(second);
  if (min < 1 || max < min) return null;
  return { hasDigits: used.has('0-9'), min, max };
}

/** PACK-REF-1 to PACK-REF-3. */
export function validateRefFormats(input: unknown): readonly PackIssue[] {
  if (!Array.isArray(input)) return [issue('PACK-REF-1', 'refFormats')];
  const issues: PackIssue[] = [];
  const modes = new Set<string>();
  input.forEach((f: unknown, i: number) => {
    const at = `refFormats[${String(i)}]`;
    if (!isRecord(f)) {
      issues.push(issue('PACK-REF-1', at));
      return;
    }
    if (hasUnknownKey(f, REF_KEYS)) issues.push(issue('PACK-REF-1', at));

    const mode = own(f, 'mode');
    if (!isNonEmptyString(mode)) issues.push(issue('PACK-REF-1', `${at}.mode`));
    else if (modes.has(mode)) issues.push(issue('PACK-REF-2', `${at}.mode`));
    else modes.add(mode);
    if (!isNonEmptyString(own(f, 'label'))) issues.push(issue('PACK-REF-1', `${at}.label`));

    const pattern = own(f, 'pattern');
    const parsed = typeof pattern === 'string' ? parseRefPattern(pattern) : null;
    if (parsed === null) issues.push(issue('PACK-REF-1', `${at}.pattern`));

    const minLen = own(f, 'minLen');
    const maxLen = own(f, 'maxLen');
    if (!Number.isInteger(minLen) || !Number.isInteger(maxLen)) {
      issues.push(issue('PACK-REF-1', `${at}.minLen`));
    } else if (parsed !== null && (minLen !== parsed.min || maxLen !== parsed.max)) {
      issues.push(issue('PACK-REF-1', `${at}.minLen`));
    }

    if (parsed !== null && parsed.hasDigits && parsed.min <= 19 && parsed.max >= 13) {
      issues.push(issue('PACK-REF-3', `${at}.pattern`));
    }
  });
  return issues;
}

// ---------------------------------------------------------------------------
// Messages: PACK-MSG-1 to PACK-MSG-4
// ---------------------------------------------------------------------------

// `deadlineAsap` has no `count`: `deadlineViews` passes none for an `asap` rule (R4.3), so a
// `{count}` there would fail at run time. Validation rejects it here instead (R5.2, R12.1).
type Role = 'title' | 'contact' | 'deadline' | 'deadlineAsap' | 'fact';
const ROLE_PLACEHOLDERS: Readonly<Record<Role, readonly string[]>> = {
  title: [],
  contact: ['value'],
  deadline: ['count'],
  deadlineAsap: [],
  fact: [],
};

interface MessageRef {
  readonly key: string;
  readonly role: Role;
  readonly at: string;
}

function collectRefs(pack: Readonly<Record<string, unknown>>): MessageRef[] {
  const out: MessageRef[] = [];
  const add = (
    section: string,
    field: string,
    roleOf: (item: Readonly<Record<string, unknown>>) => Role,
  ): void => {
    arrayAt(pack, section).forEach((item, i) => {
      if (!isRecord(item)) return;
      const key = own(item, field);
      if (typeof key === 'string')
        out.push({ key, role: roleOf(item), at: `${section}[${String(i)}].${field}` });
    });
  };
  add('steps', 'titleKey', () => 'title');
  add('contacts', 'purposeKey', () => 'contact');
  add('deadlines', 'messageKey', (d) => (own(d, 'rule') === 'asap' ? 'deadlineAsap' : 'deadline'));
  add('scamScripts', 'factCardKey', () => 'fact');
  return out;
}

function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1] ?? '').sort();
}

/** True when `needle` appears in `text` with no digit directly before or after it. */
function hasStandalone(text: string, needle: string): boolean {
  let from = 0;
  for (;;) {
    const at = text.indexOf(needle, from);
    if (at < 0) return false;
    const before = at > 0 ? text.charAt(at - 1) : '';
    const after = text.charAt(at + needle.length);
    const digitBefore = before >= '0' && before <= '9';
    const digitAfter = after >= '0' && after <= '9' && after !== '';
    if (!digitBefore && !digitAfter) return true;
    from = at + 1;
  }
}

/** Phone contact values and deadline rule numbers: text that must reach messages only through placeholders. */
function literalNeedles(pack: Readonly<Record<string, unknown>>): string[] {
  const needles: string[] = [];
  for (const c of arrayAt(pack, 'contacts')) {
    if (!isRecord(c) || own(c, 'type') !== 'phone') continue;
    const value = own(c, 'value');
    if (typeof value === 'string' && /[0-9]/.test(value)) needles.push(value);
  }
  for (const d of arrayAt(pack, 'deadlines')) {
    if (!isRecord(d)) continue;
    const rule = own(d, 'rule');
    if (!isRecord(rule)) continue;
    for (const k of ['workingDays', 'months']) {
      const n = own(rule, k);
      if (typeof n === 'number' && Number.isInteger(n) && n >= 0) needles.push(String(n));
    }
  }
  return needles;
}

/** PACK-MSG-1 to PACK-MSG-4. */
export function validateMessages(pack: unknown): readonly PackIssue[] {
  if (!isRecord(pack)) return [issue('PACK-SHAPE-1', '')];
  const messages = own(pack, 'messages');
  if (!isRecord(messages)) return [issue('PACK-MSG-1', 'messages')];
  const issues: PackIssue[] = [];

  const meta = own(pack, 'meta');
  const declared = isRecord(meta) ? arrayAt(meta, 'locales').filter(isLocale) : [];
  const present = Object.keys(messages);
  if (present.some((l) => !isLocale(l))) issues.push(issue('PACK-MSG-1', 'messages'));
  const toCheck = LOCALES.filter(
    (l) => requiredLocalesOf(pack).includes(l) || declared.includes(l) || present.includes(l),
  );

  const refs = collectRefs(pack);
  const referenced = new Set(refs.map((r) => r.key));
  const needles = literalNeedles(pack);
  const textOf = new Map<Locale, Readonly<Record<string, unknown>>>();

  for (const locale of toCheck) {
    const catalog = own(messages, locale);
    if (!isRecord(catalog)) {
      issues.push(issue('PACK-MSG-1', `messages.${locale}`));
      continue;
    }
    textOf.set(locale, catalog);
    for (const key of Object.keys(catalog)) {
      if (typeof own(catalog, key) !== 'string')
        issues.push(issue('PACK-MSG-1', `messages.${locale}`));
      else if (!referenced.has(key)) issues.push(issue('PACK-MSG-3', `messages.${locale}`));
    }
  }

  for (const ref of refs) {
    let baseline: string | null = null;
    for (const [locale, catalog] of textOf) {
      const at = `messages.${locale}[${ref.at}]`;
      const text = own(catalog, ref.key);
      if (typeof text !== 'string') {
        issues.push(issue('PACK-MSG-1', at));
        continue;
      }
      const names = placeholdersOf(text);
      const joined = names.join('\u0000');
      if (baseline === null) baseline = joined;
      else if (baseline !== joined) issues.push(issue('PACK-MSG-2', at));
      if (names.some((n) => !ROLE_PLACEHOLDERS[ref.role].includes(n)))
        issues.push(issue('PACK-MSG-2', at));
      // A `{` that is not a complete `{name}` makes `formatMessage` fail at run time (R5.2, R12.1).
      if (hasStrayBrace(text)) issues.push(issue('PACK-MSG-2', at));
      if (needles.some((n) => hasStandalone(text, n))) issues.push(issue('PACK-MSG-4', at));
    }
  }
  return issues;
}

// ---------------------------------------------------------------------------
// PACK-PII-1
// ---------------------------------------------------------------------------

const MAX_SCAN_DEPTH = 64;

/** True when the string holds 13 or more digits in a row once spaces and hyphens are ignored. */
function hasLongDigitRun(s: string): boolean {
  let run = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 48 && c <= 57) {
      run += 1;
      if (run >= 13) return true;
    } else if (c !== 32 && c !== 45) {
      run = 0;
    }
  }
  return false;
}

/** PACK-PII-1: paths of strings that hold a run of 13 or more digits. Never returns the value. */
export function scanForDigitRuns(input: unknown): readonly PackIssue[] {
  const issues: PackIssue[] = [];
  const ancestors = new WeakSet<object>();
  const walk = (v: unknown, path: string, depth: number): void => {
    if (typeof v === 'string') {
      if (hasLongDigitRun(v)) issues.push(issue('PACK-PII-1', path));
      return;
    }
    // `ancestors` stops a cyclic input; a value shared between two branches is still scanned in both.
    if (typeof v !== 'object' || v === null || depth > MAX_SCAN_DEPTH || ancestors.has(v)) return;
    ancestors.add(v);
    if (Array.isArray(v)) {
      v.forEach((item: unknown, i: number) => {
        walk(item, `${path}[${String(i)}]`, depth + 1);
      });
    } else {
      const rec = v as Readonly<Record<string, unknown>>;
      for (const key of Object.keys(rec))
        walk(own(rec, key), path === '' ? key : `${path}.${key}`, depth + 1);
    }
    ancestors.delete(v);
  };
  walk(input, '', 0);
  return issues;
}

// ---------------------------------------------------------------------------
// PACK-SCAM-1 and PACK-PKT-1
// ---------------------------------------------------------------------------

const SCRIPT_KEYS: readonly string[] = ['id', 'redFlags', 'factCardKey', 'source', 'secondary'];

/** Shape check of a Source in build mode; every problem is reported under `rule`. */
function sourceShapeIssues(input: unknown, path: string, rule: string): PackIssue[] {
  const r = validateSource(input, path, { mode: 'build' });
  return r.ok ? [] : r.error.map((i) => issue(rule, i.path));
}

/** PACK-SCAM-1. */
export function validateScamScripts(pack: unknown): readonly PackIssue[] {
  const rule = 'PACK-SCAM-1';
  if (!isRecord(pack)) return [issue(rule, 'scamScripts')];
  const scripts = own(pack, 'scamScripts');
  if (!Array.isArray(scripts)) return [issue(rule, 'scamScripts')];
  const required = requiredLocalesOf(pack);
  const messages = own(pack, 'messages');
  const issues: PackIssue[] = [];
  const ids = new Set<string>();

  scripts.forEach((s: unknown, i: number) => {
    const at = `scamScripts[${String(i)}]`;
    if (!isRecord(s)) {
      issues.push(issue(rule, at));
      return;
    }
    if (hasUnknownKey(s, SCRIPT_KEYS)) issues.push(issue(rule, at));

    const id = own(s, 'id');
    if (!isSlug(id) || ids.has(id)) issues.push(issue(rule, `${at}.id`));
    else ids.add(id);

    const flags = own(s, 'redFlags');
    if (!isRecord(flags)) {
      issues.push(issue(rule, `${at}.redFlags`));
    } else {
      for (const locale of Object.keys(flags)) {
        if (!isLocale(locale)) issues.push(issue(rule, `${at}.redFlags`));
      }
      for (const locale of LOCALES) {
        const list = own(flags, locale);
        const mustHave = required.includes(locale);
        if (list === undefined) {
          if (mustHave) issues.push(issue(rule, `${at}.redFlags.${locale}`));
        } else if (
          !Array.isArray(list) ||
          (mustHave && list.length === 0) ||
          list.some((t: unknown) => !isNonEmptyString(t))
        ) {
          issues.push(issue(rule, `${at}.redFlags.${locale}`));
        }
      }
    }

    const key = own(s, 'factCardKey');
    if (!isNonEmptyString(key)) {
      issues.push(issue(rule, `${at}.factCardKey`));
    } else {
      for (const locale of required) {
        const catalog = isRecord(messages) ? own(messages, locale) : undefined;
        if (!isRecord(catalog) || typeof own(catalog, key) !== 'string') {
          issues.push(issue(rule, `${at}.factCardKey`));
        }
      }
    }

    issues.push(...sourceShapeIssues(own(s, 'source'), `${at}.source`, rule));
  });
  return issues;
}

/** PACK-PKT-1. */
export function validatePacketFields(input: unknown): readonly PackIssue[] {
  const rule = 'PACK-PKT-1';
  if (!isRecord(input)) return [issue(rule, 'packetFields')];
  const issues: PackIssue[] = [];
  const fields = own(input, 'packetFields');
  if (!Array.isArray(fields)) {
    issues.push(issue(rule, 'packetFields'));
  } else {
    const cases = new Set<string>();
    fields.forEach((f: unknown, i: number) => {
      const at = `packetFields[${String(i)}]`;
      if (!isRecord(f)) {
        issues.push(issue(rule, at));
        return;
      }
      if (hasUnknownKey(f, ['portalField', 'caseField'])) issues.push(issue(rule, at));
      if (!isNonEmptyString(own(f, 'portalField'))) issues.push(issue(rule, `${at}.portalField`));
      const caseField = own(f, 'caseField');
      if (!isNonEmptyString(caseField) || cases.has(caseField))
        issues.push(issue(rule, `${at}.caseField`));
      else cases.add(caseField);
    });
  }
  issues.push(...sourceShapeIssues(own(input, 'packetFieldsSource'), 'packetFieldsSource', rule));
  return issues;
}
