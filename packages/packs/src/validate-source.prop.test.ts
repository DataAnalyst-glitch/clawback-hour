// country-packs validator part A, sources: P1 (R1.1), PACK-SRC-1/2/4 (R10.1, R10.2, R10.5), P16, R9.3.
// Written before the code (task 4.1). Expected values come from oracles in this file.
// Host lists are read only as data. Paths: an issue "at that path" is one whose path starts with the item path.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { cloneJson, releaseReadyPack, validPack } from '../test/pack-fixtures';
import { INDUSTRY_DOMAINS, OFFICIAL_DOMAINS } from './official-domains';
import type { Pack, PackIssue } from './pack-types';
import { validateItemSources, validateSecondary, validateSource } from './validate-source';

const OFFICIAL = OFFICIAL_DOMAINS.map((d) => d.host);
const INDUSTRY = INDUSTRY_DOMAINS.map((d) => d.host);
const INDUSTRY_HOST = must(INDUSTRY[0]);

type Json = Record<string, unknown>;
type Collection = 'steps' | 'contacts' | 'deadlines' | 'scamScripts';
const COLLECTIONS: readonly Collection[] = ['steps', 'contacts', 'deadlines', 'scamScripts'];

function issuesOf(r: ReturnType<typeof validateSource>): readonly PackIssue[] {
  return r.ok ? [] : r.error;
}
function rules(issues: readonly PackIssue[]): string[] {
  return issues.map((i) => i.rule);
}
function expectShape(issues: readonly PackIssue[]): void {
  for (const i of issues) {
    expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
    expect(i.code).toBe('GATE-PACK');
    expect(typeof i.rule).toBe('string');
    expect(typeof i.path).toBe('string');
  }
}

// Oracle: a host is official when it equals a listed host or is a subdomain of one.
function hostIsIn(host: string, list: readonly string[]): boolean {
  return list.some((h) => host === h || host.endsWith('.' + h));
}

function items(pack: Pack): { path: string; item: Json }[] {
  const out: { path: string; item: Json }[] = [];
  for (const c of COLLECTIONS) {
    (pack[c] as readonly unknown[]).forEach((it, i) =>
      out.push({ path: `${c}[${String(i)}]`, item: it as Json }),
    );
  }
  return out;
}
function allSourceIssues(pack: Pack, mode: 'build' | 'release'): PackIssue[] {
  const all: PackIssue[] = [];
  for (const { path, item } of items(pack)) {
    all.push(
      ...validateItemSources(item as { source: unknown; secondary?: unknown }, path, { mode }),
    );
  }
  return all;
}

const label = fc.stringMatching(/^[a-z][a-z0-9]{0,8}$/);
const asOfOk = '2026-11-13';
const token = fc.stringMatching(/^[a-z0-9]{6,12}$/).map((s) => `zq9${s}`);

describe('country-packs R1.1: PACK-SRC-1 every item has a source (P1)', () => {
  test('country-packs R1.1 P1: the unchanged base packs give no source issues in build and release', () => {
    expect(allSourceIssues(validPack(), 'build')).toEqual([]);
    expect(allSourceIssues(releaseReadyPack(), 'release')).toEqual([]);
  });

  const badUrls: readonly unknown[] = [
    undefined,
    '',
    'not a url',
    'http://www.pib.gov.in/x',
    'ftp://pib.gov.in/x',
    'javascript:alert(1)',
    42,
    null,
  ];
  const badAsOf: readonly unknown[] = [
    undefined,
    '',
    '2026-02-30',
    '2025-02-29',
    '2026-13-01',
    '2026-1-1',
    'soon',
    20260101,
    null,
  ];

  test('country-packs R1.1 P1: removing or corrupting source.url gives PACK-SRC-1 at that item', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...COLLECTIONS),
        fc.nat(5),
        fc.constantFrom(...badUrls),
        fc.constantFrom<'build' | 'release'>('build', 'release'),
        (coll, n, bad, mode) => {
          const pack = cloneJson(mode === 'build' ? validPack() : releaseReadyPack());
          const list = pack[coll] as unknown as Json[];
          const idx = n % list.length;
          const src = list[idx]?.['source'] as Json;
          if (bad === undefined) delete src['url'];
          else src['url'] = bad;
          const path = `${coll}[${String(idx)}]`;
          const item = list[idx] as { source: unknown };
          const issues = validateItemSources(item, path, { mode });
          expectShape(issues);
          expect(issues.some((i) => i.rule === 'PACK-SRC-1' && i.path.startsWith(path))).toBe(true);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R1.1 P1: removing or corrupting source.asOf gives PACK-SRC-1 at that item', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...COLLECTIONS),
        fc.nat(5),
        fc.constantFrom(...badAsOf),
        (coll, n, bad) => {
          const pack = cloneJson(validPack());
          const list = pack[coll] as unknown as Json[];
          const idx = n % list.length;
          const src = list[idx]?.['source'] as Json;
          if (bad === undefined) delete src['asOf'];
          else src['asOf'] = bad;
          const path = `${coll}[${String(idx)}]`;
          const issues = validateItemSources(list[idx] as { source: unknown }, path, {
            mode: 'build',
          });
          expectShape(issues);
          expect(issues.some((i) => i.rule === 'PACK-SRC-1' && i.path.startsWith(path))).toBe(true);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R1.1: a missing source object gives PACK-SRC-1', () => {
    for (const bad of [undefined, null, 'x', 5, []]) {
      const issues = validateItemSources({ source: bad }, 'steps[0]', { mode: 'build' });
      expect(issues.some((i) => i.rule === 'PACK-SRC-1')).toBe(true);
    }
  });

  test('country-packs R1.1: a leap-day asOf passes and a non-leap one fails', () => {
    expect(
      issuesOf(
        validateSource({ url: 'https://pib.gov.in/x', asOf: '2028-02-29' }, 's', { mode: 'build' }),
      ),
    ).toEqual([]);
    const r = issuesOf(
      validateSource({ url: 'https://pib.gov.in/x', asOf: '2027-02-29' }, 's', { mode: 'build' }),
    );
    expect(rules(r)).toContain('PACK-SRC-1');
  });
});

describe('country-packs R10.1: PACK-SRC-1 / PACK-SRC-2 markers and https', () => {
  test('country-packs R10.1: a marker source without url is accepted in build mode', () => {
    const r = validateSource({ asOf: asOfOk, status: 'needs-official-url' }, 's', {
      mode: 'build',
    });
    expect(r.ok).toBe(true);
  });

  test('country-packs R10.1: a marker source gives PACK-SRC-2 in release mode', () => {
    const r = validateSource({ asOf: asOfOk, status: 'needs-official-url' }, 's', {
      mode: 'release',
    });
    expect(r.ok).toBe(false);
    const issues = issuesOf(r);
    expectShape(issues);
    expect(rules(issues)).toContain('PACK-SRC-2');
  });

  test('country-packs R10.1: a marker without asOf still fails PACK-SRC-1', () => {
    const issues = issuesOf(
      validateSource({ status: 'needs-official-url' }, 's', { mode: 'build' }),
    );
    expect(rules(issues)).toContain('PACK-SRC-1');
  });

  test('country-packs R10.1: a non-https url gives PACK-SRC-1 in both modes', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('http', 'ftp', 'file', 'javascript', 'data', 'HTTP'),
        fc.constantFrom(...OFFICIAL),
        fc.constantFrom<'build' | 'release'>('build', 'release'),
        (scheme, host, mode) => {
          const issues = issuesOf(
            validateSource({ url: `${scheme}://${host}/x`, asOf: asOfOk }, 's', { mode }),
          );
          expect(rules(issues)).toContain('PACK-SRC-1');
          expectShape(issues);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R10.1: a marker item with no secondary fails release, passes build', () => {
    const base = cloneJson(validPack());
    const marked = {
      ...must(base.contacts[1]),
      source: { asOf: asOfOk, status: 'needs-official-url' },
    };
    const pack = { ...base, contacts: [base.contacts[0], marked, ...base.contacts.slice(2)] };
    const item = pack.contacts[1] as { source: unknown };
    expect(validateItemSources(item, 'contacts[1]', { mode: 'build' })).toEqual([]);
    expect(rules(validateItemSources(item, 'contacts[1]', { mode: 'release' }))).toContain(
      'PACK-SRC-2',
    );
  });
});

describe('country-packs R10.2: PACK-SRC-2 official hosts in release mode', () => {
  test('country-packs R10.2: hosts equal to or under a listed official host are accepted in release', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...OFFICIAL),
        fc.option(label, { nil: undefined }),
        (host, sub) => {
          const h = sub === undefined ? host : `${sub}.${host}`;
          const r = validateSource({ url: `https://${h}/x?y=1`, asOf: asOfOk }, 's', {
            mode: 'release',
          });
          expect(issuesOf(r)).toEqual([]);
          expect(r.ok).toBe(true);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R10.2: the two named official examples are accepted', () => {
    for (const url of ['https://www.pib.gov.in/x', 'https://pib.gov.in/x']) {
      expect(validateSource({ url, asOf: asOfOk }, 's', { mode: 'release' }).ok).toBe(true);
    }
  });

  test('country-packs R10.2: other hosts and lookalikes give PACK-SRC-2 in release and pass in build', () => {
    const named = [
      'https://example.com/x',
      'https://www.example.com/x',
      'https://pib.gov.in.evil.example/x',
      'https://evilpib.gov.in/x',
      'https://pib.gov.in@evil.example/x',
      'https://news.example.org/pib.gov.in',
      'https://www.pib.gov.in.example/x',
    ];
    for (const url of named) {
      const rel = issuesOf(validateSource({ url, asOf: asOfOk }, 's', { mode: 'release' }));
      expect(rules(rel)).toContain('PACK-SRC-2');
      expectShape(rel);
      expect(validateSource({ url, asOf: asOfOk }, 's', { mode: 'build' }).ok).toBe(true);
    }
  });

  test('country-packs R10.2: release verdict matches the host oracle for generated hosts', () => {
    const hostArb = fc.oneof(
      fc.tuple(fc.constantFrom(...OFFICIAL), label).map(([h, l]) => `${l}.${h}`),
      fc.tuple(fc.constantFrom(...OFFICIAL), label).map(([h, l]) => `${l}${h}`),
      fc.tuple(fc.constantFrom(...OFFICIAL), label).map(([h, l]) => `${h}.${l}.example`),
      fc.tuple(label, fc.constantFrom('com', 'org', 'net', 'example')).map(([l, t]) => `${l}.${t}`),
    );
    fc.assert(
      fc.property(hostArb, (host) => {
        const expectOk = hostIsIn(host, OFFICIAL);
        const rel = validateSource({ url: `https://${host}/p`, asOf: asOfOk }, 's', {
          mode: 'release',
        });
        expect(rel.ok).toBe(expectOk);
        if (!expectOk) expect(rules(issuesOf(rel))).toContain('PACK-SRC-2');
        expect(
          validateSource({ url: `https://${host}/p`, asOf: asOfOk }, 's', { mode: 'build' }).ok,
        ).toBe(true);
      }),
      fcConfig(),
    );
  });
});

describe('country-packs R10.5: industry bodies are never primary', () => {
  test('country-packs R10.5: a primary source on an industry host gives PACK-SRC-2 in release', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...INDUSTRY),
        fc.option(label, { nil: undefined }),
        (host, sub) => {
          const h = sub === undefined ? host : `${sub}.${host}`;
          const issues = issuesOf(
            validateSource({ url: `https://${h}/x`, asOf: asOfOk }, 's', { mode: 'release' }),
          );
          expect(rules(issues)).toContain('PACK-SRC-2');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R10.2: a primary source on an industry host is accepted in build mode (the host rule applies in release only)', () => {
    for (const host of INDUSTRY) {
      expect(
        validateSource({ url: `https://${host}/x`, asOf: asOfOk }, 's', { mode: 'build' }).ok,
      ).toBe(true);
    }
  });
});

describe('country-packs R10.5: PACK-SRC-4 secondary entries', () => {
  const good = (host: string): Json => ({
    url: `https://${host}/x`,
    asOf: asOfOk,
    label: 'industry-body',
  });

  test('country-packs R10.5: absent secondary is fine and valid industry entries pass in every mode', () => {
    expect(validateSecondary(undefined, 'steps[0].secondary')).toEqual([]);
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom(...INDUSTRY), { minLength: 1, maxLength: 3 }),
        (hosts) => {
          expect(validateSecondary(hosts.map(good), 'x.secondary')).toEqual([]);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R10.5: a wrong label gives PACK-SRC-4', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(undefined),
          fc.constantFrom('official', 'Industry-Body', '', 'regulator'),
          fc.nat(),
        ),
        (lab) => {
          const entry = good(INDUSTRY_HOST);
          if (lab === undefined) delete entry['label'];
          else entry['label'] = lab;
          const issues = validateSecondary([entry], 'x.secondary');
          expect(rules(issues)).toContain('PACK-SRC-4');
          expectShape(issues);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R10.5: a host outside INDUSTRY_DOMAINS gives PACK-SRC-4 (official hosts included)', () => {
    const hosts = [
      ...OFFICIAL,
      'example.com',
      `${INDUSTRY_HOST}.evil.example`,
      `evil${INDUSTRY_HOST}`,
    ];
    for (const h of hosts) {
      expect(rules(validateSecondary([good(h)], 'x.secondary'))).toContain('PACK-SRC-4');
    }
  });

  test('country-packs R10.5: a non-https or non-array secondary gives PACK-SRC-4', () => {
    expect(
      rules(validateSecondary([{ ...good(INDUSTRY_HOST), url: `http://${INDUSTRY_HOST}/x` }], 'x')),
    ).toContain('PACK-SRC-4');
    for (const bad of ['x', 5, {}, null, true]) {
      expect(rules(validateSecondary(bad, 'x'))).toContain('PACK-SRC-4');
    }
  });

  test('country-packs R10.5: PACK-SRC-4 applies in build and release alike through validateItemSources', () => {
    const item = {
      source: { url: 'https://www.pib.gov.in/x', asOf: asOfOk },
      secondary: [good('example.com')],
    };
    for (const mode of ['build', 'release'] as const) {
      expect(rules(validateItemSources(item, 'steps[0]', { mode }))).toContain('PACK-SRC-4');
    }
  });

  test('country-packs R10.5: an item whose primary is a marker and whose only link is an industry secondary still fails release', () => {
    fc.assert(
      fc.property(fc.constantFrom(...INDUSTRY), (host) => {
        const item = {
          source: { asOf: asOfOk, status: 'needs-official-url' },
          secondary: [good(host)],
        };
        const rel = validateItemSources(item, 'contacts[0]', { mode: 'release' });
        expect(rules(rel)).toContain('PACK-SRC-2');
        expect(rules(rel)).not.toContain('PACK-SRC-4');
        expect(validateItemSources(item, 'contacts[0]', { mode: 'build' })).toEqual([]);
      }),
      fcConfig(),
    );
  });
});

describe('country-packs R10.1 P16: release is stricter than build', () => {
  test('country-packs R10.1 P16: the release baseline passes release and build', () => {
    const base = releaseReadyPack();
    expect(allSourceIssues(base, 'release')).toEqual([]);
    expect(allSourceIssues(base, 'build')).toEqual([]);
  });

  test('country-packs R10.1 P16: adding one marker fails release with PACK-SRC-2, build still passes', () => {
    fc.assert(
      fc.property(fc.constantFrom(...COLLECTIONS), fc.nat(5), (coll, n) => {
        const pack = cloneJson(releaseReadyPack());
        const list = pack[coll] as unknown as Json[];
        const idx = n % list.length;
        must(list[idx])['source'] = { asOf: asOfOk, status: 'needs-official-url' };
        const rel = allSourceIssues(pack, 'release');
        expect(
          rel.some((i) => i.rule === 'PACK-SRC-2' && i.path.startsWith(`${coll}[${String(idx)}]`)),
        ).toBe(true);
        expect(allSourceIssues(pack, 'build')).toEqual([]);
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.2 P16: adding one non-official host fails release with PACK-SRC-2, build still passes', () => {
    fc.assert(
      fc.property(fc.constantFrom(...COLLECTIONS), fc.nat(5), label, (coll, n, l) => {
        const pack = cloneJson(releaseReadyPack());
        const list = pack[coll] as unknown as Json[];
        const idx = n % list.length;
        (must(list[idx])['source'] as Json)['url'] = `https://${l}.example.com/page`;
        const rel = allSourceIssues(pack, 'release');
        expect(
          rel.some((i) => i.rule === 'PACK-SRC-2' && i.path.startsWith(`${coll}[${String(idx)}]`)),
        ).toBe(true);
        expect(allSourceIssues(pack, 'build')).toEqual([]);
      }),
      fcConfig(),
    );
  });
});

describe('country-packs R9.3: issues never hold a pack value', () => {
  test('country-packs R9.3: injected values never appear in serialised issues', () => {
    fc.assert(
      fc.property(token, fc.constantFrom<'build' | 'release'>('build', 'release'), (tok, mode) => {
        const all: PackIssue[] = [
          ...issuesOf(
            validateSource({ url: `https://${tok}.example/${tok}`, asOf: tok }, 's', { mode }),
          ),
          ...issuesOf(validateSource({ url: tok, asOf: asOfOk, status: tok }, 's', { mode })),
          ...issuesOf(
            validateSource({ url: `http://${tok}.example`, asOf: asOfOk, [tok]: tok }, 's', {
              mode,
            }),
          ),
          ...validateSecondary([{ url: `https://${tok}.example`, asOf: tok, label: tok }], 'x'),
          ...validateSecondary(tok, 'x'),
          ...validateItemSources(
            { source: { url: `https://${tok}.example`, asOf: tok }, secondary: [{ label: tok }] },
            'steps[0]',
            { mode },
          ),
        ];
        expect(all.length).toBeGreaterThan(0);
        expectShape(all);
        expect(JSON.stringify(all)).not.toContain(tok);
      }),
      fcConfig(),
    );
  });
});

// ---------- Edge values (D105, factory-line gate 2) ----------
// Fixed examples. Expected issue lists are read from validate-source.ts: a value that fails a check gives
// exactly the issue at that path. No test searches issue text for a value.
describe('country-packs edge values: sources (fixed examples)', () => {
  const LONG = 'Lng\u{1F383}'.repeat(25_000);
  const EMOJI = '\u{1F383}\u{1F987}';
  const NUMBERS: readonly number[] = [
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  /** Values that are not a usable date, a status word or a URL. */
  const BAD_VALUES: readonly unknown[] = ['', EMOJI, LONG, '__proto__', 'constructor', ...NUMBERS];
  const HOSTILE_KEYS = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', ''] as const;
  const MODES = ['build', 'release'] as const;

  const nested = (depth: number): unknown => {
    let v: unknown = [];
    for (let i = 0; i < depth; i++) v = [v];
    return v;
  };
  const setOwn = (o: object, k: string, v: unknown): void => {
    Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
  };
  const exact = (rule: string, path: string): PackIssue => ({ code: 'GATE-PACK', rule, path });
  const show = (v: unknown): string => {
    if (typeof v === 'string') return JSON.stringify(v.slice(0, 12));
    if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
    return Array.isArray(v) ? 'array' : typeof v;
  };
  const validSource = (): Json => ({ url: 'https://www.pib.gov.in/x', asOf: asOfOk });
  const industryEntry = (): Json => ({
    url: `https://${INDUSTRY_HOST}/x`,
    asOf: asOfOk,
    label: 'industry-body',
  });

  function sourceContract(input: unknown, mode: 'build' | 'release'): readonly PackIssue[] {
    const copy = structuredClone(input);
    const a = validateSource(input, 's', { mode });
    const b = validateSource(input, 's', { mode });
    expect(input).toEqual(copy);
    expect(a).toEqual(b);
    const issues = issuesOf(a);
    expectShape(issues);
    return issues;
  }
  function secondaryContract(input: unknown): readonly PackIssue[] {
    const copy = structuredClone(input);
    const a = validateSecondary(input, 'x');
    const b = validateSecondary(input, 'x');
    expect(input).toEqual(copy);
    expect(a).toEqual(b);
    expectShape(a);
    return a;
  }
  function itemContract(item: { source: unknown; secondary?: unknown }): readonly PackIssue[] {
    const copy = structuredClone(item);
    const a = validateItemSources(item, 'steps[0]', { mode: 'build' });
    const b = validateItemSources(item, 'steps[0]', { mode: 'build' });
    expect(item).toEqual(copy);
    expect(a).toEqual(b);
    expectShape(a);
    return a;
  }

  test('country-packs R1.1: a source that is not a record (number, text, list, null, undefined) is PACK-SRC-1 at the source', () => {
    const inputs: readonly unknown[] = [
      ...NUMBERS,
      '',
      EMOJI,
      LONG,
      [],
      nested(200),
      null,
      undefined,
    ];
    for (const mode of MODES) {
      for (const v of inputs) {
        expect(sourceContract(v, mode), `${mode} ${show(v)}`).toEqual([exact('PACK-SRC-1', 's')]);
      }
    }
  });

  test('country-packs R1.1: an empty source record lacks asOf and url, and an empty key is an unknown key', () => {
    for (const mode of MODES) {
      expect(sourceContract({}, mode)).toEqual([
        exact('PACK-SRC-1', 's.asOf'),
        exact('PACK-SRC-1', 's.url'),
      ]);
      const emptyKey = {};
      setOwn(emptyKey, '', 1);
      expect(sourceContract(emptyKey, mode)).toEqual([
        exact('PACK-SRC-1', 's'),
        exact('PACK-SRC-1', 's.asOf'),
        exact('PACK-SRC-1', 's.url'),
      ]);
    }
  });

  test('country-packs R1.1: __proto__, constructor and other hostile keys on an otherwise valid source are unknown keys', () => {
    for (const mode of MODES) {
      for (const key of HOSTILE_KEYS) {
        const src = validSource();
        setOwn(src, key, 'x');
        expect(sourceContract(src, mode), `${mode} ${key}`).toEqual([exact('PACK-SRC-1', 's')]);
      }
    }
  });

  test('country-packs R1.1: asOf that is empty, emoji, long, hostile or a number is PACK-SRC-1 at asOf, in both modes', () => {
    for (const mode of MODES) {
      for (const v of BAD_VALUES) {
        const src = validSource();
        src['asOf'] = v;
        expect(sourceContract(src, mode), `${mode} ${show(v)}`).toEqual([
          exact('PACK-SRC-1', 's.asOf'),
        ]);
      }
    }
  });

  test('country-packs R1.1: a url that is empty, emoji, long, hostile or a number is PACK-SRC-1 at the url, in both modes', () => {
    for (const mode of MODES) {
      for (const v of BAD_VALUES) {
        const src = validSource();
        src['url'] = v;
        expect(sourceContract(src, mode), `${mode} ${show(v)}`).toEqual([
          exact('PACK-SRC-1', 's.url'),
        ]);
      }
    }
  });

  test('country-packs R10.1: a status that is not exactly needs-official-url is PACK-SRC-1 at the status', () => {
    for (const v of [...BAD_VALUES, 'needs-official-url ', 'NEEDS-OFFICIAL-URL']) {
      const src = validSource();
      src['status'] = v;
      expect(sourceContract(src, 'build'), show(v)).toEqual([exact('PACK-SRC-1', 's.status')]);
    }
  });

  test('country-packs R10.5: a secondary that is not a list (number, text, record, null) is PACK-SRC-4; an empty list is fine', () => {
    for (const v of [...NUMBERS, '', EMOJI, LONG, '__proto__', {}, null]) {
      expect(secondaryContract(v), show(v)).toEqual([exact('PACK-SRC-4', 'x')]);
    }
    expect(secondaryContract([])).toEqual([]);
    expect(secondaryContract(undefined)).toEqual([]);
  });

  test('country-packs R10.5: a secondary entry that is not a record is PACK-SRC-4 at the entry', () => {
    for (const v of [...NUMBERS, '', EMOJI, LONG, [], nested(200), null, undefined]) {
      expect(secondaryContract([v]), show(v)).toEqual([exact('PACK-SRC-4', 'x[0]')]);
    }
  });

  test('country-packs R10.5: an empty secondary record lacks label, asOf and url, and hostile keys are unknown keys', () => {
    expect(secondaryContract([{}])).toEqual([
      exact('PACK-SRC-4', 'x[0].label'),
      exact('PACK-SRC-4', 'x[0].asOf'),
      exact('PACK-SRC-4', 'x[0].url'),
    ]);
    expect(secondaryContract([industryEntry()])).toEqual([]);
    for (const key of HOSTILE_KEYS) {
      const entry = industryEntry();
      setOwn(entry, key, 'x');
      expect(secondaryContract([entry]), key).toEqual([exact('PACK-SRC-4', 'x[0]')]);
    }
  });

  test('country-packs R10.5: a secondary label, asOf or url that is empty, emoji, long, hostile or a number is PACK-SRC-4 at that field', () => {
    for (const field of ['label', 'asOf', 'url']) {
      for (const v of BAD_VALUES) {
        const entry = industryEntry();
        entry[field] = v;
        expect(secondaryContract([entry]), `${field} ${show(v)}`).toEqual([
          exact('PACK-SRC-4', `x[0].${field}`),
        ]);
      }
    }
  });

  test('country-packs R1.1 R10.5: an item with a valid source and a bad secondary, or a bad source, reports each at its own path', () => {
    for (const v of [...BAD_VALUES, {}, null]) {
      expect(itemContract({ source: validSource(), secondary: v }), show(v)).toEqual([
        exact('PACK-SRC-4', 'steps[0].secondary'),
      ]);
    }
    for (const v of [...NUMBERS, '', LONG, [], nested(200), null, undefined]) {
      expect(itemContract({ source: v }), show(v)).toEqual([
        exact('PACK-SRC-1', 'steps[0].source'),
      ]);
    }
  });
});
