// country-packs 4.5 (part C): messages and locales. PACK-MSG-1 to PACK-MSG-4 (P4, P11).
// Assumption: validateMessages receives a whole pack (it needs meta, steps, contacts, deadlines, scripts).
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { cloneJson, validPack } from '../test/pack-fixtures';
import { formatMessage } from './format-message';
import type { Pack } from './pack-types';
import { REQUIRED_LOCALES } from './validate-meta';
import { validateMessages } from './validate-text';

/** A mutable, loosely typed view of a pack for tests that edit message tables and scripts. */
interface Loose {
  meta: { country: string; locales: string[] };
  steps: { titleKey: string }[];
  contacts: { purposeKey: string }[];
  deadlines: { messageKey: string; rule: unknown }[];
  scamScripts: { factCardKey: string; redFlags: Record<string, string[]> }[];
  messages: Record<string, Record<string, string>>;
}

function loose(p: Pack): Loose {
  return cloneJson(p) as unknown as Loose;
}
function fresh(): Loose {
  return loose(validPack());
}
/** The message table of one locale; the test knows it exists. */
function cat(p: Loose, locale: string): Record<string, string> {
  return must(p.messages[locale]);
}
/** One message text; the test knows it exists. */
function txt(p: Loose, locale: string, key: string): string {
  return must(cat(p, locale)[key]);
}

function rulesOf(issues: readonly { rule: string }[]): string[] {
  return issues.map((i) => i.rule);
}

function expectShape(issues: readonly object[]): void {
  for (const i of issues) {
    expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
    expect((i as { code: string }).code).toBe('GATE-PACK');
    expect(typeof (i as { path: string }).path).toBe('string');
  }
}

function run(p: Loose): readonly { rule: string; path: string }[] {
  const issues = validateMessages(p);
  expectShape(issues);
  return issues;
}

/** Referenced keys, read straight from the fixture structure (independent of the validator). */
function referencedKeys(p: Loose): string[] {
  return [
    ...p.steps.map((s) => s.titleKey),
    ...p.contacts.map((c) => c.purposeKey),
    ...p.deadlines.map((d) => d.messageKey),
    ...p.scamScripts.map((s) => s.factCardKey),
  ];
}

function gbPack(): Loose {
  const p = fresh();
  p.meta.country = 'GB';
  p.meta.locales = ['en'];
  Reflect.deleteProperty(p.messages, 'te');
  for (const s of p.scamScripts) Reflect.deleteProperty(s.redFlags, 'te');
  return p;
}

function withHi(): Loose {
  const p = fresh();
  p.meta.locales = ['en', 'te', 'hi'];
  p.messages['hi'] = cloneJson(cat(p, 'en'));
  return p;
}

const PLACEHOLDER = /\{([^{}]*)\}/g;
function placeholders(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => m[1] ?? '').sort();
}

const CONTACT_KEY_A = 'contact.helpline-main.purpose';
const CONTACT_KEY_B = 'contact.report-portal.purpose';
const CONTACT_KEYS = [CONTACT_KEY_A, CONTACT_KEY_B];
const DEADLINE_KEY = 'deadline.bank-window.message';

describe('validateMessages: PACK-MSG-1 (key present in every required locale)', () => {
  test('country-packs R5.1: the fixture passes with no issues', () => {
    expect(run(fresh())).toEqual([]);
  });

  test('country-packs R5.1: required locales for IN are en and te', () => {
    expect([...REQUIRED_LOCALES.IN]).toEqual(['en', 'te']);
    expect([...REQUIRED_LOCALES.US]).toEqual(['en']);
    expect([...REQUIRED_LOCALES.GB]).toEqual(['en']);
  });

  test('country-packs R5.1: deleting any one referenced key from a required locale gives PACK-MSG-1 (P11)', () => {
    const keys = referencedKeys(fresh());
    fc.assert(
      fc.property(
        fc.constantFrom(...keys),
        fc.constantFrom(...REQUIRED_LOCALES.IN),
        (key, locale) => {
          const p = fresh();
          Reflect.deleteProperty(cat(p, locale), key);
          const issues = run(p);
          expect(rulesOf(issues)).toContain('PACK-MSG-1');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R5.1: US and GB need only en; an absent te is fine', () => {
    expect(run(gbPack())).toEqual([]);
    const keys = referencedKeys(gbPack());
    fc.assert(
      fc.property(fc.constantFrom(...keys), (key) => {
        const p = gbPack();
        Reflect.deleteProperty(cat(p, 'en'), key);
        expect(rulesOf(run(p))).toContain('PACK-MSG-1');
      }),
      fcConfig(),
    );
    const us = gbPack();
    us.meta.country = 'US';
    expect(run(us)).toEqual([]);
  });

  test('country-packs R5.1: an extra locale (hi) is optional when absent', () => {
    expect(run(fresh())).toEqual([]);
  });

  test('country-packs R5.1: a complete hi catalogue passes; a key missing from hi gives PACK-MSG-1 (P11)', () => {
    expect(run(withHi())).toEqual([]);
    const keys = referencedKeys(withHi());
    fc.assert(
      fc.property(fc.constantFrom(...keys), (key) => {
        const p = withHi();
        Reflect.deleteProperty(cat(p, 'hi'), key);
        expect(rulesOf(run(p))).toContain('PACK-MSG-1');
      }),
      fcConfig(),
    );
  });
});

describe('validateMessages: PACK-MSG-2 (placeholders)', () => {
  test('country-packs R5.2: renaming a placeholder in one locale gives PACK-MSG-2 (P4)', () => {
    const nameArb = fc.stringMatching(/^[a-z]{1,8}$/).filter((n) => n !== 'value' && n !== 'count');
    fc.assert(
      fc.property(
        fc.constantFrom(...CONTACT_KEYS),
        fc.constantFrom('en', 'te'),
        nameArb,
        (key, locale, name) => {
          const p = fresh();
          cat(p, locale)[key] = txt(p, locale, key).replace('{value}', `{${name}}`);
          expect(rulesOf(run(p))).toContain('PACK-MSG-2');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R5.2: dropping a placeholder in one locale gives PACK-MSG-2 (P4)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('en', 'te'),
        fc.constantFrom(...CONTACT_KEYS, DEADLINE_KEY),
        (locale, key) => {
          const p = fresh();
          const text = txt(p, locale, key);
          cat(p, locale)[key] = text.replace(/\{[a-z]+\}/, 'this');
          expect(rulesOf(run(p))).toContain('PACK-MSG-2');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R5.2: an extra placeholder in only one locale gives PACK-MSG-2', () => {
    const p = fresh();
    cat(p, 'te')[CONTACT_KEY_A] = txt(p, 'te', CONTACT_KEY_A) + ' {value}';
    expect(rulesOf(run(p))).toContain('PACK-MSG-2');
  });

  test('country-packs R5.2: a placeholder mismatch in hi is caught too', () => {
    const p = withHi();
    cat(p, 'hi')[CONTACT_KEY_A] = 'Call now.';
    expect(rulesOf(run(p))).toContain('PACK-MSG-2');
  });

  test('country-packs R5.2: placeholders are equal across locales in the fixture (oracle check of the fixture)', () => {
    const p = fresh();
    for (const key of referencedKeys(p)) {
      expect(placeholders(txt(p, 'en', key))).toEqual(placeholders(txt(p, 'te', key)));
    }
  });

  test('country-packs R5.2: role allowlist, same placeholder in all locales but not allowed for the role', () => {
    const cases: { key: string; ph: string }[] = [
      { key: CONTACT_KEY_A, ph: '{count}' },
      { key: CONTACT_KEY_B, ph: '{other}' },
      { key: DEADLINE_KEY, ph: '{value}' },
      { key: DEADLINE_KEY, ph: '{other}' },
      { key: 'step.call-helpline.title', ph: '{value}' },
      { key: 'step.tell-bank.title', ph: '{count}' },
      { key: 'fact.sample-trick.card', ph: '{value}' },
      { key: 'fact.sample-trick.card', ph: '{count}' },
      { key: 'deadline.report-soon.message', ph: '{value}' },
    ];
    for (const { key, ph } of cases) {
      const p = fresh();
      for (const l of ['en', 'te']) cat(p, l)[key] = txt(p, l, key) + ` ${ph}`;
      expect(rulesOf(run(p)), `${key} ${ph}`).toContain('PACK-MSG-2');
    }
  });

  // Fixed examples: a past counterexample must not return. Same text in every locale, so only the brace rule can flag it.
  const STRAY_BRACE_EXAMPLES = ['Open {', 'Call {value now.', '{{value}', '{', 'a { b {value}'];

  test('country-packs R5.2: a stray { that formatMessage rejects gives PACK-MSG-2 (fixed examples)', () => {
    for (const text of STRAY_BRACE_EXAMPLES) {
      const p = fresh();
      for (const l of ['en', 'te']) cat(p, l)[CONTACT_KEY_A] = text;
      expect(rulesOf(run(p)), text).toContain('PACK-MSG-2');
      expect(formatMessage(text, { value: '1930' }).ok, text).toBe(false);
    }
  });

  test('country-packs R5.2: a lone } is not a placeholder and formatMessage accepts it, so validation accepts it too', () => {
    const p = fresh();
    for (const l of ['en', 'te']) cat(p, l)[CONTACT_KEY_A] = 'Call } now {value}.';
    expect(rulesOf(run(p))).not.toContain('PACK-MSG-2');
    expect(formatMessage('Call } now {value}.', { value: '1930' }).ok).toBe(true);
  });

  test('country-packs R12.1: for contact texts, validation rejects exactly what formatMessage rejects (agreement)', () => {
    const piece = fc.constantFrom('x', ' ', '{', '}', '{value}', '{other}', '{}', '{{', '}}');
    fc.assert(
      fc.property(fc.array(piece, { maxLength: 8 }), (parts) => {
        const text = parts.join('');
        const p = fresh();
        for (const l of ['en', 'te']) cat(p, l)[CONTACT_KEY_A] = text;
        const flagged = rulesOf(run(p)).includes('PACK-MSG-2');
        expect(flagged, text).toBe(!formatMessage(text, { value: '1930' }).ok);
      }),
      fcConfig(),
    );
  });

  // The params each role gets at run time, as pack-view.ts passes them: a deadline with a number
  // rule gets `count`, an asap deadline gets nothing (R4.3).
  const ROLE_CASES = [
    { role: 'deadline', key: 'deadline.bank-window.message', params: { count: 3 } },
    { role: 'asap deadline', key: 'deadline.report-soon.message', params: {} },
  ] as const;

  test('country-packs R12.1, R4.3: for deadline and asap texts, validation rejects exactly what formatMessage rejects (agreement)', () => {
    const piece = fc.constantFrom('x', ' ', '{', '}', '{count}', '{value}', '{other}', '{}', '{{');
    fc.assert(
      fc.property(fc.constantFrom(...ROLE_CASES), fc.array(piece, { maxLength: 8 }), (c, parts) => {
        const text = parts.join('');
        const p = fresh();
        for (const l of ['en', 'te']) cat(p, l)[c.key] = text;
        const flagged = rulesOf(run(p)).includes('PACK-MSG-2');
        expect(flagged, `${c.role}: ${text}`).toBe(!formatMessage(text, c.params).ok);
      }),
      fcConfig(),
    );
  });

  test('country-packs R12.1, R4.3: fixed agreement examples per role', () => {
    const cases: { key: string; text: string; params: Readonly<Record<string, number>> }[] = [
      { key: 'deadline.bank-window.message', text: 'Within {count} days.', params: { count: 3 } },
      { key: 'deadline.bank-window.message', text: 'Within {count days.', params: { count: 3 } },
      { key: 'deadline.report-soon.message', text: 'Within {count} days.', params: {} },
      { key: 'deadline.report-soon.message', text: 'Report soon.', params: {} },
    ];
    for (const c of cases) {
      const p = fresh();
      for (const l of ['en', 'te']) cat(p, l)[c.key] = c.text;
      const flagged = rulesOf(run(p)).includes('PACK-MSG-2');
      expect(flagged, `${c.key}: ${c.text}`).toBe(!formatMessage(c.text, c.params).ok);
    }
  });

  const ASAP_KEY = 'deadline.report-soon.message';
  const COUNT_TEXT = 'Report within {count} days.';
  const deadlineOf = (p: Loose, key: string): { messageKey: string; rule: unknown } =>
    must(p.deadlines.find((d) => d.messageKey === key));

  test('country-packs R4.3: {count} in the message of an asap deadline gives PACK-MSG-2 (fixed example)', () => {
    const p = fresh();
    for (const l of ['en', 'te']) cat(p, l)[ASAP_KEY] = COUNT_TEXT;
    expect(deadlineOf(p, ASAP_KEY).rule).toBe('asap');
    expect(rulesOf(run(p))).toContain('PACK-MSG-2');
  });

  test('country-packs R4.3: the allowed placeholders follow the deadline rule, not the key', () => {
    const p = fresh();
    deadlineOf(p, DEADLINE_KEY).rule = 'asap';
    expect(rulesOf(run(p))).toContain('PACK-MSG-2'); // the fixture text still holds {count}
    const q = fresh();
    deadlineOf(q, ASAP_KEY).rule = { workingDays: 3 };
    for (const l of ['en', 'te']) cat(q, l)[ASAP_KEY] = COUNT_TEXT;
    expect(rulesOf(run(q))).not.toContain('PACK-MSG-2');
  });

  test('country-packs R5.2: allowed placeholders in the right role pass', () => {
    const p = fresh();
    expect(run(p)).toEqual([]);
    expect(placeholders(txt(p, 'en', CONTACT_KEY_A))).toEqual(['value']);
    expect(placeholders(txt(p, 'en', DEADLINE_KEY))).toEqual(['count']);
  });
});

describe('validateMessages: PACK-MSG-3 (unused keys)', () => {
  test('country-packs R5.1: a key that nothing references is rejected', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z]{3,10}\.[a-z]{3,10}\.[a-z]{3,10}$/), (key) => {
        const p = fresh();
        if (referencedKeys(p).includes(key)) return;
        for (const l of ['en', 'te']) cat(p, l)[key] = 'Plain words here.';
        expect(rulesOf(run(p))).toContain('PACK-MSG-3');
      }),
      fcConfig(),
    );
  });

  test('country-packs R5.1: an unused key in hi only is rejected too', () => {
    const p = withHi();
    cat(p, 'hi')['orphan.key.x'] = 'Plain words here.';
    expect(rulesOf(run(p))).toContain('PACK-MSG-3');
  });
});

describe('validateMessages: PACK-MSG-4 (no literal numbers in text)', () => {
  const PHONE = '1930';

  test('country-packs R12.1: a phone contact value as a standalone numeral is rejected', () => {
    const texts = [
      `Call ${PHONE} now`,
      PHONE,
      `Call (${PHONE}).`,
      `Number: ${PHONE}, then wait`,
      `Dial ${PHONE}.`,
    ];
    for (const locale of ['en', 'te']) {
      for (const t of texts) {
        const p = fresh();
        cat(p, locale)['deadline.report-soon.message'] = t;
        expect(rulesOf(run(p)), `${locale}: ${t}`).toContain('PACK-MSG-4');
      }
    }
  });

  test('country-packs R12.1: the phone number inside a longer digit run is not a standalone numeral', () => {
    const p = fresh();
    cat(p, 'en')['deadline.report-soon.message'] = 'Reference 19301 is not a helpline.';
    expect(rulesOf(run(p))).not.toContain('PACK-MSG-4');
  });

  test('country-packs R12.1: placeholders pass and the message text never leaks into issues', () => {
    const p = fresh();
    cat(p, 'en')['deadline.report-soon.message'] = 'CANARYTEXT call 1930 please';
    const issues = run(p);
    expect(rulesOf(issues)).toContain('PACK-MSG-4');
    expect(JSON.stringify(issues)).not.toContain('CANARYTEXT');
    expect(JSON.stringify(issues)).not.toContain('1930');
    expect(run(fresh())).toEqual([]);
  });

  test('country-packs R12.2: the deadline rule number as a standalone numeral is rejected', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 60 }),
        fc.boolean(),
        fc.constantFrom('en', 'te'),
        (n, useMonths, locale) => {
          const p = fresh();
          must(p.deadlines[0]).rule = useMonths ? { months: n } : { workingDays: n };
          // {count} placeholder text is fine
          expect(rulesOf(run(p))).not.toContain('PACK-MSG-4');
          cat(p, locale)[DEADLINE_KEY] = `Your bank may set a limit of ${String(n)} days {count}.`;
          expect(rulesOf(run(p))).toContain('PACK-MSG-4');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R12.2: a number that is not any rule number or phone value is not flagged', () => {
    const p = fresh();
    cat(p, 'en')['deadline.report-soon.message'] = 'Keep 7 copies.';
    cat(p, 'te')['deadline.report-soon.message'] = 'Keep 7 copies.';
    expect(rulesOf(run(p))).not.toContain('PACK-MSG-4');
  });
});

describe('validateMessages: shape and robustness', () => {
  test('country-packs R5.1: never throws on arbitrary input and issues keep the exact shape', () => {
    fc.assert(
      fc.property(fc.anything(), (v) => {
        const issues = validateMessages(v);
        expectShape(issues);
      }),
      fcConfig(),
    );
  });

  test('country-packs R5.1: the validator does not mutate its input', () => {
    const p = fresh();
    Reflect.deleteProperty(cat(p, 'te'), 'step.tell-bank.title');
    const copy = cloneJson(p);
    validateMessages(p);
    expect(p).toEqual(copy);
  });
});

// ---------- Edge values (D105, factory-line gate 2) ----------
describe('validateMessages: edge values (fixed examples)', () => {
  // A long value with emoji, ending in a canary that must never appear in any issue.
  const CANARY = 'ZQCANARYMSG';
  const LONG = `${'Lng\u{1F383}'.repeat(25_000)}${CANARY}`;
  const nested = (depth: number): unknown => {
    let v: unknown = [];
    for (let i = 0; i < depth; i++) v = [v];
    return v;
  };
  const setOwn = (o: object, k: string, v: unknown): void => {
    Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
  };
  const VALUES: readonly unknown[] = [
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    '',
    [],
    nested(200),
    { '': 1 },
    LONG,
    '\u{1F383}\u{1F987}',
  ];
  const TOP_LEVEL: readonly unknown[] = [...VALUES, {}, undefined, null];

  /** The contract: no throw, no mutation, same result twice, exact issue shape, no echo. */
  function expectContract(input: unknown): readonly { rule: string; path: string }[] {
    const copy = structuredClone(input);
    const a = validateMessages(input);
    const b = validateMessages(input);
    expect(input).toEqual(copy);
    expect(a).toEqual(b);
    expectShape(a);
    for (const i of a) expect(i.rule.startsWith('PACK-'), i.rule).toBe(true);
    expect(JSON.stringify(a)).not.toContain(CANARY);
    return a;
  }

  test('country-packs R9.3: each edge value as the whole input gives a shape issue, never a throw', () => {
    for (const v of TOP_LEVEL) {
      const issues = expectContract(v);
      expect(issues.length, String(v)).toBeGreaterThan(0);
    }
  });

  test('country-packs R5.1, R9.3: each edge value as a message text keeps the contract; a non-string text is PACK-MSG-1', () => {
    for (const v of VALUES) {
      const p = fresh();
      for (const l of ['en', 'te']) setOwn(cat(p, l), CONTACT_KEY_A, v);
      const rules = rulesOf(expectContract(p));
      // A string with no placeholder is a valid contact text (the role allows {value}, it does not require it).
      if (typeof v !== 'string') expect(rules, String(v)).toContain('PACK-MSG-1');
      else expect(rules, v.slice(0, 12)).not.toContain('PACK-MSG-1');
    }
  });

  test('country-packs R5.1, R9.3: __proto__, constructor and empty-string catalog keys are plain unused keys', () => {
    for (const k of ['__proto__', 'constructor', '']) {
      const p = fresh();
      setOwn(cat(p, 'en'), k, 'Plain text.');
      const issues = expectContract(p);
      expect(rulesOf(issues), k).toContain('PACK-MSG-3');
    }
  });

  test('country-packs R5.1, R9.3: a messages table that is an empty or deeply nested array keeps the contract', () => {
    for (const m of [[], nested(200)]) {
      const p = fresh();
      setOwn(p, 'messages', m);
      expect(rulesOf(expectContract(p))).toContain('PACK-MSG-1');
    }
  });
});
