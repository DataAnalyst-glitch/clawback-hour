// country-packs validatePack (task 4.7), written before the code. NOT RUN when written: expected RED.
// Rules come from the design ("Validation rules", build and release modes), not from the assembler.
// Assumptions:
//  - Section checks are used as a second oracle for "same issue set as the sections, concatenated".
//  - A getter that throws is out of scope: containing it would need a broad try/catch, which the
//    no-spec-gaming steering forbids. No test is written for it (cyclic input is tested).
//  - Order of sections inside the result is not asserted; order within one step index is kept.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { RELEASE_NOW, cloneJson, releaseReadyPack, validPack } from '../test/pack-fixtures';
import type { PackIssue } from './pack-types';
import { validatePack } from './validate-pack';
import { validateMeta } from './validate-meta';
import {
  validateRefFormats,
  validateMessages,
  validatePacketFields,
  validateScamScripts,
  scanForDigitRuns,
} from './validate-text';
import {
  validateContacts,
  validateDeadlines,
  validateHolidays,
  validateSteps,
} from './validate-steps';

type Json = Record<string, unknown>;
const DAY_MS = 86_400_000;

function run(
  input: unknown,
  opts?: Parameters<typeof validatePack>[1],
): readonly PackIssue[] | 'ok' {
  const r = validatePack(input, opts);
  return r.ok ? 'ok' : r.error;
}
function issuesOf(input: unknown, opts?: Parameters<typeof validatePack>[1]): readonly PackIssue[] {
  const r = validatePack(input, opts);
  if (r.ok) throw new Error('expected issues, got ok');
  return r.error;
}
function ruleSet(issues: readonly PackIssue[]): string[] {
  return issues.map((i) => i.rule);
}
function key(i: PackIssue): string {
  return `${i.rule}|${i.path}`;
}
function arr(p: Json, k: string): Json[] {
  return p[k] as Json[];
}
function fresh(): Json {
  return cloneJson(validPack()) as unknown as Json;
}

// ---- random mutation of a JSON pack ----
interface Mut {
  readonly pick: number;
  readonly keyPick: number;
  readonly op: 'delete' | 'replace' | 'unknown' | 'duplicate';
  readonly repl: unknown;
}
const replArb: fc.Arbitrary<unknown> = fc.constantFrom<unknown>(
  null,
  0,
  7,
  -1,
  '',
  'x',
  'ZQ_bad',
  [],
  {},
  [1],
  { a: 1 },
  true,
);
const mutArb: fc.Arbitrary<Mut> = fc.record({
  pick: fc.nat(10_000),
  keyPick: fc.nat(10_000),
  op: fc.constantFrom('delete', 'replace', 'unknown', 'duplicate'),
  repl: replArb,
});
function containers(root: unknown): unknown[] {
  const out: unknown[] = [];
  const walk = (v: unknown): void => {
    if (typeof v !== 'object' || v === null) return;
    out.push(v);
    for (const c of Object.values(v)) walk(c);
  };
  walk(root);
  return out;
}
function mutate(root: Json, m: Mut): void {
  const list = containers(root);
  const target = list[m.pick % list.length] as Json | unknown[];
  if (Array.isArray(target)) {
    if (target.length === 0) {
      if (m.op === 'unknown' || m.op === 'replace') target.push(cloneJson(m.repl));
      return;
    }
    const i = m.keyPick % target.length;
    if (m.op === 'delete') target.splice(i, 1);
    else if (m.op === 'duplicate') target.push(cloneJson(target[i]));
    else target[i] = cloneJson(m.repl);
    return;
  }
  const keys = Object.keys(target);
  if (m.op === 'unknown') {
    target['zqUnknownKey'] = cloneJson(m.repl);
    return;
  }
  if (keys.length === 0) return;
  const k = must(keys[m.keyPick % keys.length]);
  if (m.op === 'delete') Reflect.deleteProperty(target, k);
  else if (m.op === 'duplicate') target[`${k}Copy`] = cloneJson(target[k]);
  else target[k] = cloneJson(m.repl);
}
const mutatedArb = fc.array(mutArb, { minLength: 1, maxLength: 3 }).map((ms) => {
  const p = fresh();
  for (const m of ms) mutate(p, m);
  return p;
});
const mutatedReleaseArb = fc.array(mutArb, { minLength: 1, maxLength: 3 }).map((ms) => {
  const p = cloneJson(releaseReadyPack()) as unknown as Json;
  for (const m of ms) mutate(p, m);
  return p;
});

function sectionIssues(p: Json, mode: 'build' | 'release', now?: number): PackIssue[] {
  const o = { mode } as const;
  return [
    ...validateMeta(p['meta'], p, now === undefined ? o : { ...o, now }),
    ...validateSteps(p, o),
    ...validateContacts(p, o),
    ...validateDeadlines(p, o),
    ...validateHolidays(p, o),
    ...validateRefFormats(p['refFormats']),
    ...validateMessages(p),
    ...validateScamScripts(p),
    ...validatePacketFields(p),
    ...scanForDigitRuns(p),
  ];
}

// ---------------- (1) examples ----------------
describe('country-packs R1.1: modes', () => {
  test('country-packs R1.1: validPack() is ok in build mode (default and explicit) and the value deep-equals the input', () => {
    const input = validPack();
    const r = validatePack(input);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual(validPack());
    expect(validatePack(validPack(), { mode: 'build' }).ok).toBe(true);
  });

  test('country-packs R10.1: releaseReadyPack() is ok in release mode at RELEASE_NOW', () => {
    const r = validatePack(releaseReadyPack(), { mode: 'release', now: RELEASE_NOW });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual(releaseReadyPack());
  });

  test('country-packs R10.2: validPack() fails release mode with PACK-SRC-2 (needs-official-url marker)', () => {
    const issues = issuesOf(validPack(), { mode: 'release', now: RELEASE_NOW });
    expect(ruleSet(issues)).toContain('PACK-SRC-2');
    expect(
      issues.some((i) => i.rule === 'PACK-SRC-2' && i.path.startsWith('packetFieldsSource')),
    ).toBe(true);
  });

  test('country-packs R10.1: release mode without now, or with a stale now, fails PACK-META-8', () => {
    expect(ruleSet(issuesOf(releaseReadyPack(), { mode: 'release' }))).toContain('PACK-META-8');
    const stale = RELEASE_NOW + 200 * DAY_MS;
    expect(ruleSet(issuesOf(releaseReadyPack(), { mode: 'release', now: stale }))).toContain(
      'PACK-META-8',
    );
  });
});

// ---------------- shape at top level ----------------
describe('country-packs R1.1: PACK-SHAPE-1 at top level', () => {
  test('country-packs R1.1: non-object input and arrays are rejected with PACK-SHAPE-1', () => {
    for (const bad of [null, undefined, 0, 1, 'pack', true, [], [validPack()], [[]]]) {
      expect(ruleSet(issuesOf(bad))).toContain('PACK-SHAPE-1');
    }
  });

  test('country-packs R1.1: any JSON value that is not a plain object is rejected with PACK-SHAPE-1', () => {
    fc.assert(
      fc.property(fc.jsonValue({ maxDepth: 4 }), (v) => {
        fc.pre(typeof v !== 'object' || v === null || Array.isArray(v));
        expect(ruleSet(issuesOf(v))).toContain('PACK-SHAPE-1');
      }),
      fcConfig(),
    );
  });

  test('country-packs R1.1: an unknown top-level key is rejected with PACK-SHAPE-1', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z]{3,10}$/).map((s) => `zq${s}`),
        replArb,
        (k, v) => {
          const p = fresh();
          p[k] = v;
          expect(ruleSet(issuesOf(p))).toContain('PACK-SHAPE-1');
        },
      ),
      fcConfig(),
    );
  });
});

// ---------------- (2) P1 at pack level ----------------
describe('country-packs R1.1: P1 every item keeps a source', () => {
  const sections = ['contacts', 'steps', 'deadlines', 'scamScripts'] as const;
  const corruptions: readonly (readonly [string, 'url' | 'asOf', unknown])[] = [
    ['url removed', 'url', undefined],
    ['url not a URL', 'url', 'not a url'],
    ['url not https', 'url', 'http://www.pib.gov.in/'],
    ['url a number', 'url', 42],
    ['asOf removed', 'asOf', undefined],
    ['asOf not a real date', 'asOf', '2025-02-30'],
    ['asOf wrong format', 'asOf', '13/11/2026'],
    ['asOf a number', 'asOf', 20261113],
  ];

  test('country-packs R1.1: corrupting or removing source.url or source.asOf of any item gives PACK-SRC-1 under that item', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...sections),
        fc.nat(5),
        fc.constantFrom(...corruptions),
        (section, idx, [, field, value]) => {
          const p = fresh();
          const list = arr(p, section);
          const i = idx % list.length;
          const src = must(list[i])['source'] as Json;
          if (value === undefined) Reflect.deleteProperty(src, field);
          else src[field] = value;
          const issues = issuesOf(p);
          expect(
            issues.some(
              (x) => x.rule === 'PACK-SRC-1' && x.path.startsWith(`${section}[${String(i)}]`),
            ),
          ).toBe(true);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R1.1: removing the whole source of any item gives PACK-SRC-1 under that item', () => {
    for (const section of sections) {
      const p = fresh();
      const n = arr(p, section).length;
      for (let i = 0; i < n; i++) {
        const q = fresh();
        Reflect.deleteProperty(must(arr(q, section)[i]), 'source');
        expect(
          issuesOf(q).some(
            (x) => x.rule === 'PACK-SRC-1' && x.path.startsWith(`${section}[${String(i)}]`),
          ),
        ).toBe(true);
      }
    }
  });

  test('country-packs R1.1: a bad scam-script secondary link is reported as PACK-SRC-4 through the assembler', () => {
    const p = fresh();
    must(arr(p, 'scamScripts')[0])['secondary'] = [
      { url: 'https://example.invalid/', asOf: '2026-11-13', label: 'industry-body' },
    ];
    const issues = issuesOf(p);
    expect(issues.some((i) => i.rule === 'PACK-SRC-4' && i.path.startsWith('scamScripts[0]'))).toBe(
      true,
    );
  });

  test('country-packs R10.2: a scam-script marker source in release mode gives PACK-SRC-2 under that script', () => {
    const p = cloneJson(releaseReadyPack()) as unknown as Json;
    must(arr(p, 'scamScripts')[0])['source'] = { asOf: '2026-11-13', status: 'needs-official-url' };
    const issues = issuesOf(p, { mode: 'release', now: RELEASE_NOW });
    expect(issues.some((i) => i.rule === 'PACK-SRC-2' && i.path.startsWith('scamScripts[0]'))).toBe(
      true,
    );
  });
});

// ---------------- (3) P14 ----------------
describe('country-packs R1.1: P14 validatePack is total and pure', () => {
  test('country-packs R1.1: arbitrary JSON values never throw, stay within 200 issues, are not mutated, and are repeatable', () => {
    fc.assert(
      fc.property(
        fc.jsonValue({ maxDepth: 8 }),
        fc.constantFrom<'build' | 'release'>('build', 'release'),
        (v, mode) => {
          const copy = structuredClone(v);
          const a = validatePack(v, { mode, now: RELEASE_NOW });
          const b = validatePack(v, { mode, now: RELEASE_NOW });
          expect(v).toEqual(copy);
          expect(a).toEqual(b);
          if (!a.ok) {
            expect(a.error.length).toBeGreaterThan(0);
            expect(a.error.length).toBeLessThanOrEqual(200);
          }
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R1.1: randomly mutated packs never throw, stay within 200 issues, are not mutated, and are repeatable', () => {
    fc.assert(
      fc.property(
        mutatedArb,
        fc.constantFrom<'build' | 'release'>('build', 'release'),
        (p, mode) => {
          const copy = structuredClone(p);
          const a = validatePack(p, { mode, now: RELEASE_NOW });
          const b = validatePack(p, { mode, now: RELEASE_NOW });
          expect(p).toEqual(copy);
          expect(a).toEqual(b);
          if (a.ok) expect(a.value).toEqual(copy);
          else {
            expect(a.error.length).toBeGreaterThan(0);
            expect(a.error.length).toBeLessThanOrEqual(200);
          }
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R1.1: ok implies the sections find nothing; a section issue implies not ok (no issue is lost)', () => {
    fc.assert(
      fc.property(mutatedArb, (p) => {
        const r = validatePack(p);
        const union = sectionIssues(p, 'build');
        if (r.ok) {
          expect(union).toEqual([]);
        } else if (union.length > 0 && union.length < 150) {
          const got = new Set(r.error.map(key));
          for (const i of union) expect(got.has(key(i))).toBe(true);
        }
        if (union.length > 0) expect(r.ok).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.1: the same holds in release mode, with now passed to the meta check', () => {
    fc.assert(
      fc.property(mutatedReleaseArb, (p) => {
        const r = validatePack(p, { mode: 'release', now: RELEASE_NOW });
        const union = sectionIssues(p, 'release', RELEASE_NOW);
        if (r.ok) expect(union).toEqual([]);
        else if (union.length < 150) {
          const got = new Set(r.error.map(key));
          for (const i of union) expect(got.has(key(i))).toBe(true);
        }
        if (union.length > 0) expect(r.ok).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('country-packs R1.1: scam-script source problems appear under PACK-SRC-* as well as PACK-SCAM-1, and nothing else is added', () => {
    fc.assert(
      fc.property(mutatedArb, (p) => {
        const r = validatePack(p);
        fc.pre(!r.ok);
        const allowed = new Set(sectionIssues(p, 'build').map(key));
        for (const i of (r as { error: readonly PackIssue[] }).error) {
          if (allowed.has(key(i))) continue;
          // Extra issues beyond the sections are only the scam-script source rules and the top-level shape rule.
          const srcExtra = /^PACK-SRC-[124]$/.test(i.rule) && i.path.startsWith('scamScripts[');
          const shape = i.rule === 'PACK-SHAPE-1';
          expect(srcExtra || shape).toBe(true);
        }
      }),
      fcConfig(),
    );
  });

  test('country-packs R1.1: a cyclic pack does not throw and is rejected', () => {
    const p = fresh();
    p['self'] = p;
    expect(() => validatePack(p)).not.toThrow();
    expect(validatePack(p).ok).toBe(false);

    const q = fresh();
    (q['meta'] as Json)['loop'] = q['meta'];
    expect(() => validatePack(q)).not.toThrow();
    expect(validatePack(q).ok).toBe(false);

    const r = fresh();
    must(arr(r, 'steps')[0])['requires'] = [arr(r, 'steps')];
    expect(() => validatePack(r)).not.toThrow();
  });

  test('country-packs R1.1: a very deep value does not throw', () => {
    let deep: unknown = 'x';
    for (let i = 0; i < 3000; i++) deep = { a: deep };
    const p = fresh();
    p['messages'] = deep;
    expect(() => validatePack(p)).not.toThrow();
    expect(validatePack(p).ok).toBe(false);
  });

  test('country-packs R1.1: at most 200 issues are returned and their order is kept', () => {
    const p = fresh();
    const steps = arr(p, 'steps');
    for (let i = 0; i < 300; i++)
      steps.push({ id: 'BAD_ID', titleKey: 7, critical: 'x', requires: 'x', source: 1 });
    // The sections alone find more than 200 problems, so truncation must happen.
    expect(validateSteps(p, { mode: 'build' }).length).toBeGreaterThan(200);
    const issues = issuesOf(p);
    expect(issues.length).toBe(200);
    const idx = issues
      .map((i) => /^steps\[(\d+)\]/.exec(i.path))
      .filter((m): m is RegExpExecArray => m !== null)
      .map((m) => Number(m[1]));
    for (let i = 1; i < idx.length; i++)
      expect(must(idx[i])).toBeGreaterThanOrEqual(must(idx[i - 1]));
  });
});

// ---------------- (4) issue shape and privacy ----------------
describe('country-packs R9.3: issues are { code, rule, path } and never carry pack text', () => {
  test('country-packs R9.3: every issue is exactly { code: GATE-PACK, rule, path } with string rule and path', () => {
    fc.assert(
      fc.property(fc.oneof(mutatedArb, fc.jsonValue({ maxDepth: 5 })), (p) => {
        const r = validatePack(p);
        if (r.ok) return;
        for (const i of r.error) {
          expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
          expect(i.code).toBe('GATE-PACK');
          expect(typeof i.rule).toBe('string');
          expect(typeof i.path).toBe('string');
          expect(i.rule.length).toBeGreaterThan(0);
        }
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.3: a planted distinctive value never appears in the issues', () => {
    const tok = fc.stringMatching(/^[a-z0-9]{8,14}$/).map((s) => `zq9${s}`);
    fc.assert(
      fc.property(tok, fc.nat(7), (t, where) => {
        const p = fresh();
        const planted = `ZQ_${t}`; // upper case and underscore: invalid as an id, not a URL, not a date
        switch (where % 8) {
          case 0:
            must(arr(p, 'steps')[2])['id'] = planted;
            break;
          case 1:
            (must(arr(p, 'contacts')[0])['source'] as Json)['url'] = planted;
            break;
          case 2:
            (must(arr(p, 'deadlines')[0])['source'] as Json)['asOf'] = planted;
            break;
          case 3:
            (p['meta'] as Json)['note'] = `${planted} 1234567890123`;
            break;
          case 4:
            ((p['messages'] as Json)['en'] as Json)['step.call-helpline.title'] =
              `${planted} 1234567890123 {oops}`;
            break;
          case 5:
            must(arr(p, 'refFormats')[0])['label'] = 7;
            must(arr(p, 'refFormats')[0])['pattern'] = planted;
            break;
          case 6:
            must(arr(p, 'packetFields')[0])['caseField'] = '';
            must(arr(p, 'packetFields')[1])['portalField'] = 5;
            (p['meta'] as Json)['version'] = planted.repeat(8);
            break;
          default:
            must(arr(p, 'scamScripts')[0])['id'] = planted;
            must(arr(p, 'scamScripts')[0])['secondary'] = [
              { url: planted, asOf: planted, label: planted },
            ];
        }
        const text = JSON.stringify(issuesOf(p, { mode: 'release', now: RELEASE_NOW }));
        expect(text).not.toContain(t);
        expect(text).not.toContain('1234567890123');
      }),
      fcConfig(),
    );
  });
});

// ---------------- (5) mutation classes at pack level ----------------
describe('country-packs R5.1: each mutation class maps to its rule at pack level', () => {
  test('country-packs R5.1: removing a referenced key from te gives PACK-MSG-1', () => {
    const keys = Object.keys((validPack().messages as unknown as Json)['te'] as Json);
    fc.assert(
      fc.property(fc.constantFrom(...keys), (k) => {
        const p = fresh();
        Reflect.deleteProperty((p['messages'] as Json)['te'] as Json, k);
        expect(ruleSet(issuesOf(p))).toContain('PACK-MSG-1');
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.3: a 13-digit run in meta.note gives PACK-PII-1 at meta.note', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[0-9]{13,19}$/), (digits) => {
        const p = fresh();
        (p['meta'] as Json)['note'] = `ref ${digits}`;
        const issues = issuesOf(p);
        expect(issues.some((i) => i.rule === 'PACK-PII-1' && i.path === 'meta.note')).toBe(true);
        expect(JSON.stringify(issues)).not.toContain(digits);
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.3: a 12-digit run in meta.note gives no PACK-PII-1', () => {
    const p = fresh();
    (p['meta'] as Json)['note'] = 'ref 123456789012';
    expect(validatePack(p).ok).toBe(true);
  });

  test('country-packs R2.2: an underscore step id gives PACK-STEP-1 at steps[2].id', () => {
    const p = fresh();
    must(arr(p, 'steps')[2])['id'] = 'file_report';
    const issues = issuesOf(p);
    expect(issues.some((i) => i.rule === 'PACK-STEP-1' && i.path === 'steps[2].id')).toBe(true);
  });

  test('country-packs R5.1: refFormat ^[A-Za-z0-9]{6,24}$ with min 6 and max 24 gives PACK-REF-3', () => {
    const p = fresh();
    arr(p, 'refFormats')[0] = {
      mode: 'upi',
      label: 'UPI reference',
      pattern: '^[A-Za-z0-9]{6,24}$',
      minLen: 6,
      maxLen: 24,
    };
    const issues = issuesOf(p);
    expect(issues.some((i) => i.rule === 'PACK-REF-3' && i.path.startsWith('refFormats[0]'))).toBe(
      true,
    );
  });

  test('country-packs R4.1: holidays as an array (old shape) gives PACK-HOL-1', () => {
    const p = fresh();
    p['holidays'] = ['2026-01-26'];
    expect(ruleSet(issuesOf(p))).toContain('PACK-HOL-1');
  });

  test('country-packs R10.3: helplineContact removed with status ready gives PACK-META-5; with status draft the pack is ok', () => {
    const ready = fresh();
    delete (ready['meta'] as Json)['helplineContact'];
    expect(
      issuesOf(ready).some((i) => i.rule === 'PACK-META-5' && i.path === 'meta.helplineContact'),
    ).toBe(true);

    const draft = fresh();
    delete (draft['meta'] as Json)['helplineContact'];
    (draft['meta'] as Json)['status'] = 'draft';
    expect(run(draft)).toBe('ok');
  });

  test('country-packs R6.3: a draft pack fails release mode with PACK-META-7', () => {
    const p = cloneJson(releaseReadyPack()) as unknown as Json;
    (p['meta'] as Json)['status'] = 'draft';
    expect(ruleSet(issuesOf(p, { mode: 'release', now: RELEASE_NOW }))).toContain('PACK-META-7');
  });
});

// ---------------- (6) mode and now do not leak ----------------
describe('country-packs R10.1: mode and now do not leak', () => {
  test('country-packs R10.1: build mode ignores now', () => {
    fc.assert(
      fc.property(
        mutatedArb,
        fc.oneof(
          fc.integer(),
          fc.constant(Number.NaN),
          fc.constant(Number.POSITIVE_INFINITY),
          fc.constant(undefined),
        ),
        (p, now) => {
          const base = validatePack(p);
          const nowOpt = now === undefined ? {} : { now };
          expect(validatePack(p, { ...nowOpt })).toEqual(base);
          expect(validatePack(p, { mode: 'build', ...nowOpt })).toEqual(base);
          expect(validatePack(p, { mode: 'build' })).toEqual(base);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R10.1: a release call does not change a later build call, and calls in either order agree', () => {
    const p = validPack();
    const build1 = validatePack(p);
    const rel = validatePack(p, { mode: 'release', now: RELEASE_NOW });
    const build2 = validatePack(p);
    expect(build1.ok).toBe(true);
    expect(rel.ok).toBe(false);
    expect(build2).toEqual(build1);
    const rr = releaseReadyPack();
    expect(validatePack(rr, { mode: 'release', now: RELEASE_NOW }).ok).toBe(true);
    expect(validatePack(rr, { mode: 'release', now: RELEASE_NOW + 200 * DAY_MS }).ok).toBe(false);
    expect(validatePack(rr, { mode: 'release', now: RELEASE_NOW }).ok).toBe(true);
  });

  test('country-packs R10.1: release mode only adds issues; every build issue is still reported', () => {
    fc.assert(
      fc.property(mutatedArb, (p) => {
        const b = validatePack(p);
        const r = validatePack(p, { mode: 'release', now: RELEASE_NOW });
        if (!b.ok) {
          expect(r.ok).toBe(false);
          if (!r.ok && b.error.length + r.error.length < 150) {
            const got = new Set(r.error.map(key));
            const missing = b.error.filter((i) => !got.has(key(i)) && i.rule !== 'PACK-SRC-1');
            expect(missing).toEqual([]);
          }
        }
      }),
      fcConfig(),
    );
  });
});

// ---------------- (7) edge values (D105, factory-line gate 2) ----------------
describe('country-packs R1.1: validatePack edge values (fixed examples)', () => {
  const CANARY = 'ZQCANARYPACK';
  const LONG = `${'Lng\u{1F383}'.repeat(25_000)}${CANARY}`;
  const nested = (depth: number): unknown => {
    let v: unknown = [];
    for (let i = 0; i < depth; i++) v = [v];
    return v;
  };
  const setOwn = (o: object, k: string, v: unknown): void => {
    Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
  };
  const NUMBERS: readonly number[] = [
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];

  /** The contract: no throw, no mutation, same result twice, at most 200 issues of the exact shape, no echo. */
  function expectContract(
    input: unknown,
    mode: 'build' | 'release',
  ): ReturnType<typeof validatePack> {
    const copy = structuredClone(input);
    const a = validatePack(input, { mode, now: RELEASE_NOW });
    const b = validatePack(input, { mode, now: RELEASE_NOW });
    expect(input).toEqual(copy);
    expect(a).toEqual(b);
    if (a.ok) {
      expect(a.value).toEqual(copy);
    } else {
      expect(a.error.length).toBeGreaterThan(0);
      expect(a.error.length).toBeLessThanOrEqual(200);
      for (const i of a.error) {
        expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
        expect(i.code).toBe('GATE-PACK');
      }
      expect(JSON.stringify(a.error)).not.toContain(CANARY);
    }
    return a;
  }

  test('country-packs R1.1, R9.3: edge values as the whole input are rejected, never a throw', () => {
    const inputs: readonly unknown[] = [...NUMBERS, '', LONG, [], {}, { '': 1 }, nested(200)];
    for (const v of inputs) {
      for (const mode of ['build', 'release'] as const) {
        expect(expectContract(v, mode).ok, String(v).slice(0, 12)).toBe(false);
      }
    }
  });

  test('country-packs R1.1, R9.3: edge numbers in rules and the offset keep the contract and are rejected', () => {
    for (const n of NUMBERS) {
      const offset = fresh();
      (offset['meta'] as Json)['utcOffsetMinutes'] = n;
      const days = fresh();
      must(arr(days, 'deadlines')[0])['rule'] = { workingDays: n };
      const months = fresh();
      must(arr(months, 'deadlines')[0])['rule'] = { months: n };
      for (const p of [days, months]) {
        expect(expectContract(p, 'build').ok, `rule ${String(n)}`).toBe(false);
      }
      // -0 is an integer offset inside the range, so only NaN and the infinities must fail here.
      if (!Object.is(n, -0)) expect(expectContract(offset, 'build').ok, String(n)).toBe(false);
      else expectContract(offset, 'build');
    }
  });

  test('country-packs R9.3: a long emoji note and a long message text keep the contract and never echo', () => {
    const note = fresh();
    (note['meta'] as Json)['note'] = LONG;
    const msg = fresh();
    ((msg['messages'] as Json)['en'] as Json)['contact.helpline-main.purpose'] = LONG;
    ((msg['messages'] as Json)['te'] as Json)['contact.helpline-main.purpose'] = LONG;
    for (const p of [note, msg]) {
      for (const mode of ['build', 'release'] as const) expectContract(p, mode);
    }
  });

  test('country-packs R1.1: __proto__, constructor and empty-string keys on a step or contact are rejected', () => {
    for (const k of ['__proto__', 'constructor', '']) {
      const step = fresh();
      setOwn(must(arr(step, 'steps')[0]), k, 'x');
      const contact = fresh();
      setOwn(must(arr(contact, 'contacts')[0]), k, 'x');
      for (const p of [step, contact]) expect(expectContract(p, 'build').ok, k).toBe(false);
    }
  });

  test('country-packs R1.1: empty and deeply nested arrays in place of a section keep the contract', () => {
    for (const section of ['steps', 'contacts', 'deadlines', 'packetFields']) {
      for (const v of [[], nested(200), [nested(200)]]) {
        const p = fresh();
        p[section] = v;
        expectContract(p, 'build');
      }
    }
  });
});
