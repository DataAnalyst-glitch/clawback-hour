// P10 (payload shape is closed) and P20 (errors leak no payload) for validateDraft.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { EVENT_TYPE_LIST, validDraftArb } from '../test/arbitraries';
import { validateDraft } from './validate-draft';

type Draft = { id: string; type: string; payload: Record<string, unknown> };

const expectInvalid = (d: unknown) => {
  const r = validateDraft(d);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error.code).toBe('E-EVENT-INVALID');
};

const wrongTyped = fc.oneof(
  fc.constant(null),
  fc.constant(undefined),
  fc.boolean(),
  fc.double(),
  fc.array(fc.nat()),
  fc.object(),
);

describe('validateDraft properties', () => {
  test('foundation R8.1: every draft built from the payload table is accepted unchanged', () => {
    fc.assert(
      fc.property(validDraftArb, (d) => {
        expect(validateDraft(d)).toEqual({ ok: true, value: d });
      }),
      fcConfig(),
    );
  });

  test('foundation R8.7: an unknown payload key is always rejected', () => {
    fc.assert(
      fc.property(validDraftArb, fc.string(), fc.jsonValue(), (d: Draft, key, v) => {
        fc.pre(!(key in d.payload));
        expectInvalid({ ...d, payload: { ...d.payload, [key]: v } });
      }),
      fcConfig(),
    );
  });

  test('foundation R8.7: an unknown top-level key is always rejected', () => {
    fc.assert(
      fc.property(validDraftArb, fc.string(), (d: Draft, key) => {
        fc.pre(!['id', 'type', 'payload'].includes(key));
        expectInvalid({ ...d, [key]: 1 });
      }),
      fcConfig(),
    );
  });

  test('foundation R8.7: replacing any payload field with a wrong-typed value is rejected', () => {
    fc.assert(
      fc.property(validDraftArb, fc.nat(), wrongTyped, (d: Draft, pick, v) => {
        const keys = Object.keys(d.payload);
        fc.pre(keys.length > 0);
        const key = keys[pick % keys.length] ?? '';
        fc.pre(typeof v !== typeof d.payload[key]);
        expectInvalid({ ...d, payload: { ...d.payload, [key]: v } });
      }),
      fcConfig(),
    );
  });

  test('foundation R8.7: a bad id or a type outside the closed set is rejected', () => {
    const badId = fc.oneof(
      fc.constant(''),
      fc.stringMatching(/^[A-Za-z0-9_-]{65,80}$/),
      fc.stringMatching(/^[A-Za-z0-9]{0,5}[^A-Za-z0-9_-][A-Za-z0-9]{0,5}$/),
    );
    fc.assert(
      fc.property(validDraftArb, badId, fc.string(), (d: Draft, id, type) => {
        expectInvalid({ ...d, id });
        fc.pre(!(EVENT_TYPE_LIST as readonly string[]).includes(type));
        expectInvalid({ ...d, type });
      }),
      fcConfig(),
    );
  });

  test('foundation R9.3: a fact value over 64 characters or with a line break is rejected', () => {
    const longValue = fc.string({ minLength: 65, maxLength: 200 });
    const withBreak = fc
      .tuple(
        fc.string({ maxLength: 30 }),
        fc.constantFrom('\n', '\r', '\u2028', '\u2029'),
        fc.string({ maxLength: 30 }),
      )
      .map(([a, br, b]) => a + br + b);
    fc.assert(
      fc.property(fc.oneof(longValue, withBreak), (value) => {
        expectInvalid({ id: 'f1', type: 'FACT_CONFIRMED', payload: { key: 'utr', value } });
      }),
      fcConfig(),
    );
  });

  test('foundation R14.3: no error contains a canary placed in any text field', () => {
    fc.assert(
      fc.property(
        validDraftArb,
        fc.stringMatching(/^[a-z]{6}$/),
        fc.nat(),
        (d: Draft, tail, pick) => {
          const canary = `CANARY-${tail}\n${'z'.repeat(70)}`; // too long and multi-line: always invalid
          const keys = Object.keys(d.payload);
          const target = keys.length === 0 ? 'extra' : (keys[pick % keys.length] ?? 'extra');
          const variants = [
            { ...d, payload: { ...d.payload, [target]: canary } },
            { ...d, id: canary },
            { ...d, type: canary },
            { ...d, payload: { ...d.payload, [canary]: canary } },
          ];
          for (const v of variants) {
            const r = validateDraft(v);
            expect(r.ok).toBe(false);
            expect(JSON.stringify(r)).not.toContain('CANARY');
          }
        },
      ),
      fcConfig(),
    );
  });
});
