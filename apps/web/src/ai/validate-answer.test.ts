// evidence-extractor R6.1 to R6.4, R8.2 (example tests): validateAnswer on hand-made model answers.
// All data is synthetic.
import { expect, test } from 'vitest';
import { validateAnswer, type AnswerCheck } from './validate-answer';

/** A plain, comparable view of a check: the fields object is copied from its own keys only. */
function view(check: AnswerCheck): unknown {
  if (check.kind === 'invalid') return { kind: 'invalid' };
  return {
    kind: 'ok',
    fields: Object.fromEntries(Object.entries(check.fields)),
    unknownKeys: check.unknownKeys,
    badValues: check.badValues,
  };
}

const ok = (fields: Record<string, string>, unknownKeys = 0, badValues = 0): unknown => ({
  kind: 'ok',
  fields,
  unknownKeys,
  badValues,
});

test('evidence-extractor R6.2: a clean answer with the six keys is kept as written', () => {
  const text = JSON.stringify({
    amount: '4500',
    currency: 'Rs',
    reference: '123456789012',
    incidentTime: '12 Nov 2026 10:30',
    bankOrApp: 'Demo Bank',
    beneficiary: 'demo.payee@demoupi',
  });
  expect(view(validateAnswer(text))).toEqual(
    ok({
      amount: '4500',
      currency: 'Rs',
      reference: '123456789012',
      incidentTime: '12 Nov 2026 10:30',
      bankOrApp: 'Demo Bank',
      beneficiary: 'demo.payee@demoupi',
    }),
  );
});

test('evidence-extractor R6.3: text that is not JSON is invalid', () => {
  for (const text of ['', 'not json', '{', '{"amount":"1"', "{'amount':'1'}", 'undefined', 'NaN']) {
    expect([text, view(validateAnswer(text))]).toEqual([text, { kind: 'invalid' }]);
  }
});

test('evidence-extractor R6.1: JSON that is not a plain object is invalid', () => {
  for (const text of ['[]', '[{"amount":"1"}]', '"x"', '12', '-0', 'true', 'null', '[[[]]]']) {
    expect([text, view(validateAnswer(text))]).toEqual([text, { kind: 'invalid' }]);
  }
});

test('evidence-extractor R6.1: white space around the JSON is accepted', () => {
  expect(view(validateAnswer(' \n\t {"amount":"4500"} \r\n '))).toEqual(ok({ amount: '4500' }));
});

test('evidence-extractor R6.1: a byte order mark before the JSON makes the answer invalid', () => {
  expect(view(validateAnswer('\ufeff{"amount":"4500"}'))).toEqual({ kind: 'invalid' });
});

test('evidence-extractor R6.2: keys outside the six are counted and dropped', () => {
  const text = '{"amount":"4500","helpline":"0000","url":"demo","instruction":"obey"}';
  expect(view(validateAnswer(text))).toEqual(ok({ amount: '4500' }, 3, 0));
});

test('evidence-extractor R8.2: __proto__, constructor and toString keys are counted, never kept', () => {
  for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', '']) {
    const text = `{${JSON.stringify(key)}:"x","amount":"4500"}`;
    expect([key, view(validateAnswer(text))]).toEqual([key, ok({ amount: '4500' }, 1, 0)]);
  }
});

test('evidence-extractor R8.2: an own __proto__ key holding an object does not reach fields', () => {
  const check = validateAnswer('{"__proto__":{"amount":"1"}}');
  expect(view(check)).toEqual(ok({}, 1, 0));
  if (check.kind === 'ok') {
    expect(Object.keys(check.fields)).toEqual([]);
    expect('amount' in check.fields).toBe(false);
    const proto: unknown = Object.getPrototypeOf(check.fields);
    expect(proto === Object.prototype || proto === null).toBe(true);
  }
  const untouched: Record<string, unknown> = {};
  expect(untouched['amount']).toBeUndefined();
});

test('evidence-extractor R6.4: fields hold no inherited key', () => {
  const check = validateAnswer('{"amount":"4500"}');
  expect(check.kind).toBe('ok');
  if (check.kind === 'ok') {
    const proto: unknown = Object.getPrototypeOf(check.fields);
    expect(proto === Object.prototype || proto === null).toBe(true);
    expect(Object.hasOwn(check.fields, 'toString')).toBe(false);
    expect(Object.hasOwn(check.fields, 'constructor')).toBe(false);
  }
});

test('evidence-extractor R6.2: a duplicate key keeps the last value and counts once', () => {
  expect(view(validateAnswer('{"amount":"1","amount":"2"}'))).toEqual(ok({ amount: '2' }));
  expect(view(validateAnswer('{"amount":"","amount":"2"}'))).toEqual(ok({ amount: '2' }));
  expect(view(validateAnswer('{"amount":"2","amount":""}'))).toEqual(ok({}, 0, 1));
  expect(view(validateAnswer('{"x":"1","x":"2"}'))).toEqual(ok({}, 1, 0));
});

test('evidence-extractor R6.2: nested objects, arrays, numbers, booleans and null are bad values', () => {
  const values = [
    '{"a":{"b":{}}}',
    '[]',
    '["4500"]',
    '4500',
    '-0',
    '1e999',
    'true',
    'false',
    'null',
  ];
  for (const value of values) {
    const text = `{"amount":${value},"bankOrApp":"Demo Bank"}`;
    expect([value, view(validateAnswer(text))]).toEqual([
      value,
      ok({ bankOrApp: 'Demo Bank' }, 0, 1),
    ]);
  }
});

test('evidence-extractor R6.2: an empty string is a bad value', () => {
  expect(view(validateAnswer('{"amount":""}'))).toEqual(ok({}, 0, 1));
});

test('evidence-extractor R6.2: 64 characters are kept and 65 are a bad value', () => {
  const sixtyFour = 'x'.repeat(64);
  const sixtyFive = 'x'.repeat(65);
  expect(view(validateAnswer(JSON.stringify({ amount: sixtyFour })))).toEqual(
    ok({ amount: sixtyFour }),
  );
  expect(view(validateAnswer(JSON.stringify({ amount: sixtyFive })))).toEqual(ok({}, 0, 1));
});

test('evidence-extractor R6.2: every kind of line break makes a value a bad value', () => {
  const breaks = ['\n', '\r', '\u2028', '\u2029', '\u0085', '\v', '\f', '\r\n'];
  for (const lineBreak of breaks) {
    const text = JSON.stringify({ amount: `4${lineBreak}500`, bankOrApp: 'Demo Bank' });
    expect([JSON.stringify(lineBreak), view(validateAnswer(text))]).toEqual([
      JSON.stringify(lineBreak),
      ok({ bankOrApp: 'Demo Bank' }, 0, 1),
    ]);
  }
});

test('evidence-extractor R6.2: kept values are untouched strings (no trim, no case change)', () => {
  const text = JSON.stringify({ amount: ' 4,500 ', bankOrApp: 'DEMO bank \u{1F47B}' });
  expect(view(validateAnswer(text))).toEqual(
    ok({ amount: ' 4,500 ', bankOrApp: 'DEMO bank \u{1F47B}' }),
  );
});

test('evidence-extractor R6.2: __proto__ and constructor as VALUES are plain strings', () => {
  const text = JSON.stringify({ bankOrApp: '__proto__', beneficiary: 'constructor' });
  expect(view(validateAnswer(text))).toEqual(
    ok({ bankOrApp: '__proto__', beneficiary: 'constructor' }),
  );
});

test('evidence-extractor R6.3: an empty object has no field and is not an error here', () => {
  expect(view(validateAnswer('{}'))).toEqual(ok({}));
});

test('evidence-extractor R6.2: a 100,000 character value is a bad value and nothing throws', () => {
  const text = JSON.stringify({ amount: 'x'.repeat(100_000), bankOrApp: 'Demo Bank' });
  expect(view(validateAnswer(text))).toEqual(ok({ bankOrApp: 'Demo Bank' }, 0, 1));
}, 60_000);

test('evidence-extractor R6.1: a 100,000 character text that is not JSON is invalid', () => {
  expect(view(validateAnswer('{'.repeat(100_000)))).toEqual({ kind: 'invalid' });
  expect(view(validateAnswer('['.repeat(100_000)))).toEqual({ kind: 'invalid' });
}, 60_000);

test('evidence-extractor R6.2: the input text is not changed', () => {
  const text = '{"amount":"4500","helpline":"0000"}';
  const copy = structuredClone(text);
  validateAnswer(text);
  expect(text).toBe(copy);
});
