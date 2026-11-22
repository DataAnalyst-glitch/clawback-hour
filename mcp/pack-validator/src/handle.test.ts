// Tests for the clawback-pack-validator MCP server (D114, T-126). Written before the code.
// Title slug: hygiene (GATE-TITLE) accepts "<kebab-slug> R<x.y>:". No spec exists for this server, so
// the nearest existing slug, country-packs, is used: R9.3 (issues are a rule id and a path, never a
// value), R4.1 (deadlines), R1.1 (sources). The choice is recorded in docs/DECISIONS.md.
// Oracles are written here: ages come from Date arithmetic, banned-phrase indexes from indexOf.
import fc from 'fast-check';
import { getPack, validatePack, type CountryCode, type Pack } from '@clawback/packs';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { BANNED_PHRASES } from './banned-phrases';
import { handle, handleLine, type HandleContext, type JsonRpcResponse } from './handle';

const ctx: HandleContext = { loadPack: getPack };
const COUNTRIES: readonly CountryCode[] = ['IN', 'GB', 'US'];
const DAY_MS = 86_400_000;

type Rec = Record<string, unknown>;

function isRec(v: unknown): v is Rec {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function req(method: string, params?: unknown, id: unknown = 1): unknown {
  return params === undefined
    ? { jsonrpc: '2.0', id, method }
    : { jsonrpc: '2.0', id, method, params };
}

function resultOf(res: JsonRpcResponse | null): Rec {
  if (res === null || !('result' in res) || !isRec(res.result))
    throw new Error('expected a result');
  return res.result;
}

function errorOf(res: JsonRpcResponse | null): { code: number; message: string; id: unknown } {
  if (res === null || !('error' in res)) throw new Error('expected an error');
  return { code: res.error.code, message: res.error.message, id: res.id };
}

function call(name: string, args: unknown): { text: string; isError: boolean } {
  const r = resultOf(handle(req('tools/call', { name, arguments: args }), ctx));
  const content = r['content'];
  if (!Array.isArray(content) || content.length !== 1) throw new Error('expected one content item');
  const item: unknown = content[0];
  if (!isRec(item) || item['type'] !== 'text' || typeof item['text'] !== 'string') {
    throw new Error('expected a text item');
  }
  return { text: item['text'], isError: r['isError'] === true };
}

function invalidParams(name: string, args: unknown): void {
  const e = errorOf(handle(req('tools/call', { name, arguments: args }), ctx));
  expect(e.code).toBe(-32602);
}

function packOf(c: CountryCode): Pack {
  const r = getPack(c);
  if (!r.ok) throw new Error('bundled pack failed build validation');
  return r.value;
}

describe('clawback-pack-validator: protocol', () => {
  test('country-packs R9.3: initialize echoes a sane requested version and names the server', () => {
    const r = resultOf(handle(req('initialize', { protocolVersion: '2025-03-26' }, 7), ctx));
    expect(r['protocolVersion']).toBe('2025-03-26');
    expect(r['capabilities']).toEqual({ tools: {} });
    expect(r['serverInfo']).toEqual({ name: 'clawback-pack-validator', version: '0.1.0' });
  });

  test('country-packs R9.3: initialize falls back to 2025-06-18 for a missing or odd version', () => {
    for (const params of [undefined, {}, { protocolVersion: 5 }, { protocolVersion: 'x y' }]) {
      const r = resultOf(handle(req('initialize', params), ctx));
      expect(r['protocolVersion']).toBe('2025-06-18');
    }
    const huge = resultOf(handle(req('initialize', { protocolVersion: 'v'.repeat(5000) }), ctx));
    expect(huge['protocolVersion']).toBe('2025-06-18');
  });

  test('country-packs R9.3: initialize with params that are not an object is -32602', () => {
    for (const params of [5, 'x', [], null]) {
      expect(errorOf(handle(req('initialize', params), ctx)).code).toBe(-32602);
    }
  });

  test('country-packs R9.3: ping returns an empty result and keeps string and number ids', () => {
    for (const id of [1, 0, -5, 'abc', '', '😀']) {
      const res = handle(req('ping', undefined, id), ctx);
      expect(res).toEqual({ jsonrpc: '2.0', id, result: {} });
    }
  });

  test('country-packs R9.3: tools/list returns the three tools with valid object schemas', () => {
    const r = resultOf(handle(req('tools/list'), ctx));
    const tools = r['tools'];
    if (!Array.isArray(tools)) throw new Error('tools must be an array');
    const names = tools.map((t: unknown) => (isRec(t) ? t['name'] : undefined));
    expect(names).toEqual(['validate_pack', 'lint_copy', 'check_deadlines']);
    for (const t of tools as unknown[]) {
      if (!isRec(t)) throw new Error('tool must be an object');
      expect(typeof t['description']).toBe('string');
      expect(t['annotations']).toEqual({ readOnlyHint: true });
      const schema = t['inputSchema'];
      if (!isRec(schema)) throw new Error('inputSchema must be an object');
      expect(schema['type']).toBe('object');
      const props = schema['properties'];
      if (!isRec(props)) throw new Error('properties must be an object');
      const keys = Object.keys(props);
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        const p = props[key];
        if (!isRec(p)) throw new Error('property must be an object');
        expect(typeof p['type']).toBe('string');
        if (p['maxLength'] !== undefined) expect(Number.isInteger(p['maxLength'])).toBe(true);
        if (p['enum'] !== undefined) expect(Array.isArray(p['enum'])).toBe(true);
      }
      const required = schema['required'];
      if (required !== undefined) {
        if (!Array.isArray(required)) throw new Error('required must be an array');
        for (const k of required as unknown[]) expect(keys).toContain(k);
      }
      const oneOf = schema['oneOf'];
      if (oneOf !== undefined) {
        if (!Array.isArray(oneOf)) throw new Error('oneOf must be an array');
        for (const branch of oneOf as unknown[]) {
          if (!isRec(branch) || !Array.isArray(branch['required'])) throw new Error('bad branch');
          for (const k of branch['required'] as unknown[]) expect(keys).toContain(k);
        }
      }
    }
  });

  test('country-packs R9.3: schema limits match the documented sizes', () => {
    const r = resultOf(handle(req('tools/list'), ctx));
    const text = JSON.stringify(r);
    expect(text).toContain('"maxLength":200000}');
    expect(text).toContain('"maxLength":20000}');
  });

  test('country-packs R9.3: an unknown method is -32601 and keeps the id', () => {
    const e = errorOf(handle(req('no/such', undefined, 'q'), ctx));
    expect(e.code).toBe(-32601);
    expect(e.id).toBe('q');
  });

  test('country-packs R9.3: __proto__ and constructor are unknown methods, not crashes', () => {
    for (const m of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      expect(errorOf(handle(req(m), ctx)).code).toBe(-32601);
    }
  });

  test('country-packs R9.3: malformed requests are -32600 with a null id', () => {
    const bad: unknown[] = [
      null,
      42,
      'text',
      true,
      [],
      [req('ping')],
      {},
      { jsonrpc: '2.0' },
      { jsonrpc: '1.0', id: 1, method: 'ping' },
      { id: 1, method: 'ping' },
      { jsonrpc: '2.0', id: 1, method: 5 },
      { jsonrpc: '2.0', id: 1 },
    ];
    for (const m of bad) {
      const e = errorOf(handle(m, ctx));
      expect(e.code).toBe(-32600);
    }
  });

  test('country-packs R9.3: an id that is not a string or finite number is -32600 with a null id', () => {
    for (const id of [NaN, Infinity, -Infinity, null, undefined, {}, [], true, 1n]) {
      const e = errorOf(handle({ jsonrpc: '2.0', id, method: 'ping' }, ctx));
      expect(e.code).toBe(-32600);
      expect(e.id).toBeNull();
    }
  });

  test('country-packs R9.3: notifications get no reply', () => {
    expect(handle({ jsonrpc: '2.0', method: 'notifications/initialized' }, ctx)).toBeNull();
    expect(
      handle({ jsonrpc: '2.0', method: 'notifications/cancelled', params: {} }, ctx),
    ).toBeNull();
    expect(handle({ jsonrpc: '2.0', method: 'no/such' }, ctx)).toBeNull();
  });

  test('country-packs R9.3: a request with a missing id is a notification and gets no reply', () => {
    expect(handle({ jsonrpc: '2.0', method: 'tools/list' }, ctx)).toBeNull();
    expect(handle({ jsonrpc: '2.0', method: 'ping' }, ctx)).toBeNull();
    expect(handle({ jsonrpc: '2.0', method: 'initialize', params: {} }, ctx)).toBeNull();
  });

  test('country-packs R9.3: tools/call needs a known tool name and an object for arguments', () => {
    for (const params of [
      undefined,
      5,
      {},
      { name: 5 },
      { name: 'nope', arguments: {} },
      { name: '__proto__', arguments: {} },
      { name: 'constructor' },
      { name: 'lint_copy', arguments: [] },
      { name: 'lint_copy', arguments: 'x' },
      { name: 'lint_copy', arguments: null },
    ]) {
      expect(errorOf(handle(req('tools/call', params), ctx)).code).toBe(-32602);
    }
  });

  test('country-packs R9.3: arguments given only through __proto__ are not read', () => {
    const line =
      '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"lint_copy","arguments":{"__proto__":{"text":"guaranteed"}}}}';
    const parsed: unknown = JSON.parse(line);
    expect(errorOf(handle(parsed, ctx)).code).toBe(-32602);
  });

  test('country-packs R9.3: handle never throws and always answers with jsonrpc 2.0 or null', () => {
    fc.assert(
      fc.property(fc.anything(), (m) => {
        const r = handle(m, ctx);
        expect(r ?? { jsonrpc: '2.0' }).toMatchObject({ jsonrpc: '2.0' });
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.3: errors never repeat raw input (property)', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 40 }), (s) => {
        const canary = `CANARY_${s}_END`;
        const probes: unknown[] = [
          req(canary),
          req('tools/call', { name: canary, arguments: {} }),
          req('tools/call', { name: 'validate_pack', arguments: { country: canary } }),
          req('tools/call', {
            name: 'check_deadlines',
            arguments: { country: 'IN', today: canary },
          }),
          req('tools/call', { name: 'lint_copy', arguments: { text: 5, extra: canary } }),
          req('initialize', canary),
          { jsonrpc: canary, id: 1, method: 'ping' },
          { jsonrpc: '2.0', id: 1, method: { m: canary } },
        ];
        for (const p of probes) {
          const res = handle(p, ctx);
          expect(JSON.stringify(res)).not.toContain(canary);
        }
      }),
      fcConfig<[string]>({
        examples: [['__proto__'], ['constructor'], ['😀'], ['\u0000'], ['x'.repeat(40)]],
      }),
    );
  });

  test('country-packs R9.3: very long method and tool names get short fixed errors', () => {
    const long = 'm'.repeat(100_000);
    const a = handle(req(long), ctx);
    expect(errorOf(a).code).toBe(-32601);
    expect(JSON.stringify(a).length).toBeLessThan(300);
    const b = handle(req('tools/call', { name: long }), ctx);
    expect(errorOf(b).code).toBe(-32602);
    expect(JSON.stringify(b).length).toBeLessThan(300);
  }, 60_000);
});

describe('clawback-pack-validator: handleLine', () => {
  test('country-packs R9.3: a valid line gives one JSON line equal to handle()', () => {
    const msg = req('ping', undefined, 9);
    const out = handleLine(JSON.stringify(msg), ctx);
    expect(out).not.toBeNull();
    expect(JSON.parse(out ?? 'null') as unknown).toEqual(handle(msg, ctx));
    expect(out).not.toContain('\n');
  });

  test('country-packs R9.3: blank lines and notifications give no output', () => {
    expect(handleLine('', ctx)).toBeNull();
    expect(handleLine('   ', ctx)).toBeNull();
    expect(handleLine('{"jsonrpc":"2.0","method":"notifications/initialized"}', ctx)).toBeNull();
  });

  test('country-packs R9.3: text that is not JSON is -32700 with a null id and no echo', () => {
    const out = handleLine('{not json CANARY_LINE', ctx);
    const parsed: unknown = JSON.parse(out ?? 'null');
    expect(isRec(parsed) && isRec(parsed['error']) ? parsed['error']['code'] : undefined).toBe(
      -32700,
    );
    expect(isRec(parsed) ? parsed['id'] : undefined).toBeNull();
    expect(out).not.toContain('CANARY_LINE');
  });

  test('country-packs R9.3: a line over 1,000,000 characters is -32600 without echo', () => {
    const out = handleLine(`"${'a'.repeat(1_000_001)}"`, ctx);
    const parsed: unknown = JSON.parse(out ?? 'null');
    expect(isRec(parsed) && isRec(parsed['error']) ? parsed['error']['code'] : undefined).toBe(
      -32600,
    );
    expect((out ?? '').length).toBeLessThan(300);
  }, 60_000);
});

describe('clawback-pack-validator: validate_pack', () => {
  test.each(COUNTRIES)(
    'country-packs R9.3: validate_pack reports %s the same as the pack validator',
    (c) => {
      const direct = getPack(c);
      const { text, isError } = call('validate_pack', { country: c });
      expect(isError).toBe(false);
      const lines = text.split('\n');
      expect(lines[0]).toBe(direct.ok ? 'validate_pack: PASS' : 'validate_pack: FAIL');
      expect(lines[1]).toBe(`Issues: ${String(direct.ok ? 0 : direct.error.length)}`);
      const issueLines = lines.filter((l) => l.startsWith('- code='));
      expect(issueLines.length).toBe(direct.ok ? 0 : direct.error.length);
      if (!direct.ok) {
        for (const i of direct.error) {
          const path = i.path === '' ? '(pack root)' : i.path;
          expect(issueLines).toContain(
            `- code=${i.code} rule=${i.rule} path=${path} message=Pack rule ${i.rule} failed at ${path}.`,
          );
        }
      }
    },
  );

  test('country-packs R9.3: the bundled India pack passes build validation', () => {
    expect(call('validate_pack', { country: 'IN' }).text.split('\n')[0]).toBe(
      'validate_pack: PASS',
    );
  });

  test.each(COUNTRIES)(
    'country-packs R9.3: packJson of the %s pack gives the same text as country',
    (c) => {
      const json = JSON.stringify(packOf(c));
      expect(call('validate_pack', { packJson: json })).toEqual(
        call('validate_pack', { country: c }),
      );
    },
  );

  test('country-packs R9.3: a pack with a missing section fails with the library issues', () => {
    const { steps: _steps, ...rest } = packOf('IN');
    const direct = validatePack(rest, { mode: 'build' });
    expect(direct.ok).toBe(false);
    const { text, isError } = call('validate_pack', { packJson: JSON.stringify(rest) });
    expect(isError).toBe(false);
    expect(text.split('\n')[0]).toBe('validate_pack: FAIL');
    expect(text.split('\n').filter((l) => l.startsWith('- code=')).length).toBe(
      direct.ok ? -1 : direct.error.length,
    );
  });

  test('country-packs R9.3: text that is not JSON is a tool error, not a protocol error', () => {
    const r = call('validate_pack', { packJson: '{nope CANARY_PACK' });
    expect(r.isError).toBe(true);
    expect(r.text).not.toContain('CANARY_PACK');
    expect(r.text).toContain('E-PACK-JSON');
  });

  test('country-packs R9.3: packJson edge values fail cleanly and never leak keys', () => {
    for (const json of [
      '{"__proto__":{"x":1}}',
      '{"constructor":{"prototype":1}}',
      '{"CANARY_KEY":1}',
      '[]',
      'null',
      '""',
      '1',
      '{"meta":{},"steps":[[[[[[]]]]]]}',
      '"😀"',
    ]) {
      const r = call('validate_pack', { packJson: json });
      expect(r.isError).toBe(false);
      expect(r.text.split('\n')[0]).toBe('validate_pack: FAIL');
      expect(r.text).not.toContain('CANARY_KEY');
    }
  });

  test('country-packs R9.3: packJson of exactly 200000 characters is accepted, one more is -32602', () => {
    const ok = call('validate_pack', { packJson: `${' '.repeat(199_999)}{` });
    expect(ok.isError).toBe(true);
    invalidParams('validate_pack', { packJson: ' '.repeat(200_001) });
  }, 60_000);

  test('country-packs R9.3: bad arguments for validate_pack are -32602', () => {
    for (const args of [
      {},
      { country: 'FR' },
      { country: 'in' },
      { country: 5 },
      { country: '__proto__' },
      { packJson: 5 },
      { country: 'IN', packJson: '{}' },
      undefined,
    ]) {
      invalidParams('validate_pack', args);
    }
  });
});

describe('clawback-pack-validator: lint_copy', () => {
  test('country-packs R9.3: the banned list holds exactly the eight documented phrases', () => {
    expect([...BANNED_PHRASES].sort()).toEqual(
      [
        'always recover',
        'fraud-proof',
        'get your money back',
        'guarantee',
        'guaranteed',
        '100% recovery',
        'risk-free',
        'safe now',
      ].sort(),
    );
  });

  test.each([...BANNED_PHRASES])(
    'country-packs R9.3: lint_copy flags "%s" with its index',
    (phrase) => {
      const text = `Hello. ${phrase} for you.`;
      const { text: out, isError } = call('lint_copy', { text });
      expect(isError).toBe(false);
      expect(out.split('\n')[0]).toBe('lint_copy: FAIL');
      expect(out).toContain(`- "${phrase}" at index ${String(text.toLowerCase().indexOf(phrase))}`);
    },
  );

  test('country-packs R9.3: matching ignores case', () => {
    const { text } = call('lint_copy', { text: 'GUARANTEED and Risk-Free' });
    expect(text).toContain('- "guaranteed" at index 0');
    expect(text).toContain('- "risk-free" at index 15');
  });

  test('country-packs R9.3: guaranteed is one hit and does not also report guarantee', () => {
    const { text } = call('lint_copy', { text: 'It is guaranteed.' });
    expect(text).toContain('"guaranteed"');
    expect(text).not.toContain('"guarantee" at');
  });

  test('country-packs R9.3: whole words only', () => {
    for (const clean of [
      'unguaranteed',
      'safe nowhere',
      'riskfree',
      'always recovered',
      'the guaranteeing body',
    ]) {
      expect(call('lint_copy', { text: clean }).text.split('\n')[0]).toBe('lint_copy: PASS');
    }
  });

  test('country-packs R9.3: clean text passes and says a person still reviews it', () => {
    const { text, isError } = call('lint_copy', {
      text: 'This is not your fault. These steps give you the best chance.',
    });
    expect(isError).toBe(false);
    expect(text.split('\n')[0]).toBe('lint_copy: PASS');
    expect(text).toContain('does not mean');
  });

  test('country-packs R9.3: the empty string passes', () => {
    expect(call('lint_copy', { text: '' }).text.split('\n')[0]).toBe('lint_copy: PASS');
  });

  test('country-packs R9.3: every hit is listed, in index order', () => {
    const { text } = call('lint_copy', { text: 'risk-free? risk-free! guaranteed' });
    const lines = text.split('\n').filter((l) => l.startsWith('- "'));
    expect(lines).toEqual([
      '- "risk-free" at index 0',
      '- "risk-free" at index 11',
      '- "guaranteed" at index 22',
    ]);
  });

  test('country-packs R9.3: emoji, other scripts and null characters do not break the scan', () => {
    const text = '😀 గ్యారంటీ \u0000 get your money back 😀';
    const { text: out } = call('lint_copy', { text });
    expect(out).toContain(`- "get your money back" at index ${String(text.indexOf('get'))}`);
  });

  test('country-packs R9.3: text of exactly 20000 characters is scanned, one more is -32602', () => {
    const edge = `${'x '.repeat(9_990)}guaranteed`;
    expect(edge.length).toBeLessThanOrEqual(20_000);
    expect(call('lint_copy', { text: 'a'.repeat(20_000) }).text.split('\n')[0]).toBe(
      'lint_copy: PASS',
    );
    invalidParams('lint_copy', { text: 'a'.repeat(20_001) });
    expect(call('lint_copy', { text: edge }).text).toContain('"guaranteed"');
  }, 60_000);

  test('country-packs R9.3: bad arguments for lint_copy are -32602', () => {
    for (const args of [{}, { text: 5 }, { text: null }, { text: ['guaranteed'] }, undefined]) {
      invalidParams('lint_copy', args);
    }
  });

  test('country-packs R9.3: a banned phrase between non-word characters is found at its index (property)', () => {
    const filler = fc
      .array(fc.constantFrom(' ', '.', '!', '😀', '\n', '(', ')'), { maxLength: 8 })
      .map((a) => a.join(''));
    fc.assert(
      fc.property(fc.constantFrom(...BANNED_PHRASES), filler, filler, (phrase, pre, post) => {
        const { text } = call('lint_copy', { text: `${pre}${phrase}${post}` });
        expect(text).toContain(`- "${phrase}" at index ${String(pre.length)}`);
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.3: text with no banned letters never reports a hit (property)', () => {
    fc.assert(
      fc.property(fc.string({ unit: fc.constantFrom('x', 'y', 'z', ' ', '1', '😀') }), (s) => {
        expect(call('lint_copy', { text: s }).text.split('\n')[0]).toBe('lint_copy: PASS');
      }),
      fcConfig(),
    );
  });
});

describe('clawback-pack-validator: check_deadlines', () => {
  const STALE_DAYS = 90;

  function ageDays(asOf: string, today: string): number {
    return Math.round(
      (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${asOf}T00:00:00Z`)) / DAY_MS,
    );
  }

  function expectedLines(c: CountryCode, today: string): string[] {
    const pack = packOf(c);
    const line = (kind: string, id: string, asOf: string): string => {
      const age = ageDays(asOf, today);
      return `${kind} ${id}: asOf ${asOf}, ${String(age)} days old, ${age > STALE_DAYS ? 'STALE' : 'fresh'}`;
    };
    const wanted = new Set<string>();
    if (pack.meta.helplineContact !== undefined) wanted.add(pack.meta.helplineContact);
    for (const s of pack.steps)
      if (s.critical && s.contactRef !== undefined) wanted.add(s.contactRef);
    return [
      line('meta', 'lastVerified', pack.meta.lastVerified),
      ...pack.deadlines.map((d) => line('deadline', d.id, d.source.asOf)),
      ...pack.steps.filter((s) => s.critical).map((s) => line('step', s.id, s.source.asOf)),
      ...pack.contacts
        .filter((k) => wanted.has(k.id))
        .map((k) => line('contact', k.id, k.source.asOf)),
    ];
  }

  const TODAYS = ['2020-01-01', '2026-11-16', '2026-12-31', '2030-01-01'];

  for (const c of COUNTRIES) {
    for (const today of TODAYS) {
      test(`country-packs R4.1 R1.1: check_deadlines lists every source for ${c} on ${today}`, () => {
        const { text, isError } = call('check_deadlines', { country: c, today });
        expect(isError).toBe(false);
        const lines = text.split('\n');
        const expected = expectedLines(c, today);
        const itemLines = lines.filter((l) => /^(meta|deadline|step|contact) /.test(l));
        expect(itemLines).toEqual(expect.arrayContaining(expected));
        expect(itemLines.length).toBe(expected.length);
        const stale = expected.filter((l) => l.endsWith('STALE')).length;
        expect(lines).toContain(
          `Summary: ${String(stale)} of ${String(expected.length)} sources older than 90 days.`,
        );
      });
    }
  }

  test('country-packs R4.1: the first line names the country and the date given by the caller', () => {
    expect(
      call('check_deadlines', { country: 'GB', today: '2026-11-16' }).text.split('\n')[0],
    ).toBe('check_deadlines: GB as of 2026-11-16');
  });

  test('country-packs R4.1: a source of exactly 90 days is fresh and 91 days is STALE', () => {
    const asOf = packOf('IN').meta.lastVerified;
    const base = Date.parse(`${asOf}T00:00:00Z`);
    const iso = (days: number): string => new Date(base + days * DAY_MS).toISOString().slice(0, 10);
    const at90 = call('check_deadlines', { country: 'IN', today: iso(90) }).text;
    const at91 = call('check_deadlines', { country: 'IN', today: iso(91) }).text;
    expect(at90).toContain(`meta lastVerified: asOf ${asOf}, 90 days old, fresh`);
    expect(at91).toContain(`meta lastVerified: asOf ${asOf}, 91 days old, STALE`);
  });

  test('country-packs R4.1: a pack that fails validation gives a tool error with a next step', () => {
    const failing: HandleContext = {
      loadPack: () => ({
        ok: false,
        error: [{ code: 'GATE-PACK', rule: 'PACK-SHAPE-1', path: '' }],
      }),
    };
    const r = resultOf(
      handle(
        req('tools/call', {
          name: 'check_deadlines',
          arguments: { country: 'IN', today: '2026-11-16' },
        }),
        failing,
      ),
    );
    expect(r['isError']).toBe(true);
    expect(JSON.stringify(r)).toContain('validate_pack');
  });

  test('country-packs R4.1: bad arguments for check_deadlines are -32602', () => {
    for (const args of [
      {},
      { country: 'IN' },
      { today: '2026-11-16' },
      { country: 'FR', today: '2026-11-16' },
      { country: 'IN', today: '2026-02-30' },
      { country: 'IN', today: '2026-1-1' },
      { country: 'IN', today: '2026-11-16T00:00:00Z' },
      { country: 'IN', today: '' },
      { country: 'IN', today: 20261116 },
      { country: 'IN', today: NaN },
      { country: '__proto__', today: '2026-11-16' },
      { country: 'IN', today: 'x'.repeat(100_000) },
    ]) {
      invalidParams('check_deadlines', args);
    }
  }, 60_000);
});
