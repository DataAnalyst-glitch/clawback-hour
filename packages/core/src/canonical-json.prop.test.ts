// P2 (key order, round trip) and P3 (rejection of non-JSON values) for canonicalJson.
// Expectations come from the rule in foundation R7.5 and standard JSON, never from canonicalJson.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { canonicalJson } from './canonical-json';

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

/** Rebuilds a value with every object's keys in a different insertion order. */
function permuteKeys(v: Json, shift: number): Json {
  if (Array.isArray(v)) return v.map((x) => permuteKeys(x, shift));
  if (v !== null && typeof v === 'object') {
    const keys = Object.keys(v);
    const n = keys.length;
    const order = keys.map((_, i) => keys[(i + shift) % n] ?? '').reverse();
    const out: { [k: string]: Json } = {};
    // defineProperty keeps an own "__proto__" key; plain assignment would set the prototype and drop it.
    for (const k of order) {
      Object.defineProperty(out, k, {
        value: permuteKeys(v[k] ?? null, shift),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return out;
  }
  return v;
}

const json = fc.jsonValue({ maxDepth: 4 }) as fc.Arbitrary<Json>;

function valueOf(r: ReturnType<typeof canonicalJson>): string {
  if (!r.ok) throw new Error(`unexpected ${r.error.code}`);
  return r.value;
}

describe('canonicalJson: accepted values (P2)', () => {
  test('foundation R7.5: shuffling object key order gives the same string', () => {
    fc.assert(
      fc.property(json, fc.nat(20), (v, shift) => {
        expect(valueOf(canonicalJson(permuteKeys(v, shift)))).toBe(valueOf(canonicalJson(v)));
      }),
      fcConfig(),
    );
  });

  test('foundation R7.5: parsing the output gives back the same JSON value', () => {
    fc.assert(
      fc.property(json, (v) => {
        const expected: unknown = JSON.parse(JSON.stringify(v));
        expect(JSON.parse(valueOf(canonicalJson(v)))).toEqual(expected);
      }),
      fcConfig(),
    );
  });

  test('foundation R7.5: flat objects list keys in UTF-16 code unit order with no whitespace', () => {
    fc.assert(
      fc.property(fc.dictionary(fc.string(), fc.integer()), (obj) => {
        const keys = Object.keys(obj).sort(); // default sort compares UTF-16 code units
        const expected = `{${keys.map((k) => `${JSON.stringify(k)}:${String(obj[k])}`).join(',')}}`;
        expect(valueOf(canonicalJson(obj))).toBe(expected);
      }),
      fcConfig(),
    );
  });

  test('foundation R7.5: integer-like keys are ordered as strings, not numbers', () => {
    expect(valueOf(canonicalJson({ b: 1, a: 2, '10': 3, '9': 4 }))).toBe(
      '{"10":3,"9":4,"a":2,"b":1}',
    );
    expect(valueOf(canonicalJson({ é: 1, z: 2, Z: 3 }))).toBe('{"Z":3,"z":2,"é":1}');
  });

  test('foundation R7.5: output has no whitespace outside strings', () => {
    expect(valueOf(canonicalJson({ a: [1, { b: 'x y' }], c: null }))).toBe(
      '{"a":[1,{"b":"x y"}],"c":null}',
    );
    expect(valueOf(canonicalJson(-0))).toBe('0');
    expect(valueOf(canonicalJson(Object.create(null) as object))).toBe('{}');
  });
});

class Box {
  readonly v = 1;
}

const bad = fc.oneof(
  fc.constant(undefined),
  fc.constant(Number.NaN),
  fc.constant(Number.POSITIVE_INFINITY),
  fc.constant(Number.NEGATIVE_INFINITY),
  fc.constant(() => 1),
  fc.constant(Symbol('s')),
  fc.bigInt(),
  fc.constant(new Box()),
  fc.constant(new Map()),
  fc.constant(new Set()),
  fc.constant(new Uint8Array(2)),
  fc.constant(
    (() => {
      const holey: unknown[] = [1];
      holey[2] = 3; // index 1 is a hole
      return holey;
    })(),
  ),
  fc.constant({ [Symbol('k')]: 1 }),
);

/** Wraps a bad value at a random depth inside arrays and objects. */
const containsBad = fc
  .tuple(bad, fc.array(fc.tuple(fc.boolean(), fc.string()), { maxLength: 4 }), json)
  .map(([b, wrappers, sibling]) =>
    wrappers.reduce<unknown>(
      (inner, [asArray, key]) => (asArray ? [sibling, inner] : { [key]: inner, s: sibling }),
      b,
    ),
  );

function cyclic(): unknown {
  const a: { self?: unknown; list: unknown[] } = { list: [] };
  a.self = a;
  a.list.push(a);
  return { wrap: a };
}

describe('canonicalJson: rejected values (P3)', () => {
  test('foundation R7.5: any value containing a non-JSON part is E-EVENT-INVALID', () => {
    fc.assert(
      fc.property(containsBad, (v) => {
        const r = canonicalJson(v);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.code).toBe('E-EVENT-INVALID');
      }),
      fcConfig(),
    );
  });

  test('foundation R14.1: cycles are rejected without throwing', () => {
    const r = canonicalJson(cyclic());
    expect(r).toEqual({ ok: false, error: { code: 'E-EVENT-INVALID' } });
  });

  test('foundation R14.3: the error carries no part of the input', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9]{4,12}$/), (tail) => {
        const canary = `CANARY-${tail}`;
        const r = canonicalJson({ [canary]: canary, bad: undefined });
        expect(JSON.stringify(r)).not.toContain(canary);
      }),
      fcConfig(),
    );
  });

  test('foundation R7.5: a repeated (non-cyclic) reference is fine', () => {
    const shared = { x: 1 };
    expect(valueOf(canonicalJson({ a: shared, b: [shared, shared] }))).toBe(
      '{"a":{"x":1},"b":[{"x":1},{"x":1}]}',
    );
  });
});
