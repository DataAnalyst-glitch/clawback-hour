// evidence-extractor R5.1 (reading of 2026-11: mask the whole paste first, then cut to 2000): both
// buildRequest (ai/build-request.ts) and runExtraction (ritual/extraction-port.ts) must give the same
// result as the reference written here. A secret that straddles the cut must leave no digit, a cut inside
// a mask token cuts before the token, and no surrogate pair is split. All data is synthetic.
import { maskSensitive } from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { createFakePort, runExtraction, type Scheduler } from '../ritual/extraction-port';
import { DATA_LABEL, SYSTEM_INSTRUCTION, buildRequest, readData } from './build-request';

const BULLET = 0x2022;
const MASK = '\u2022'.repeat(4);
const LIMIT = 2000;

// ---- digit table by code point (not \p{Nd}): the code point of the zero of each script ----

const ZEROS: readonly number[] = [
  0x30, 0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50,
  0xed0, 0xf20, 0x1040, 0xff10,
];

/** The digit value 0 to 9 of a code point, or -1 when it is not a digit. */
function digitValue(cp: number): number {
  for (const zero of ZEROS) {
    if (cp >= zero && cp <= zero + 9) return cp - zero;
  }
  return -1;
}

function valuesOf(text: string): ReadonlySet<number> {
  const values = new Set<number>();
  for (const ch of text) {
    const v = digitValue(ch.codePointAt(0) ?? -1);
    if (v >= 0) values.add(v);
  }
  return values;
}

function leakedValues(text: string, secretValues: ReadonlySet<number>): number[] {
  const leaked: number[] = [];
  for (const ch of text) {
    const v = digitValue(ch.codePointAt(0) ?? -1);
    if (v >= 0 && secretValues.has(v)) leaked.push(v);
  }
  return leaked;
}

function longestDigitRun(text: string): number {
  let run = 0;
  let best = 0;
  for (const ch of text) {
    run = digitValue(ch.codePointAt(0) ?? -1) >= 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

function bulletRunsAreWholeTokens(text: string): boolean {
  let run = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === BULLET) {
      run += 1;
    } else {
      if (run % 4 !== 0) return false;
      run = 0;
    }
  }
  return run % 4 === 0;
}

function endsWithHighSurrogate(text: string): boolean {
  const last = text.charCodeAt(text.length - 1);
  return last >= 0xd800 && last <= 0xdbff;
}

// ---- the reference: mask the full paste, cut to 2000 units, drop a cut token, drop a lone high surrogate ----

function reference(paste: string): string {
  const masked = maskSensitive(paste).text;
  if (masked.length <= LIMIT) return masked;
  let head = masked.slice(0, LIMIT);
  if (masked.charCodeAt(LIMIT - 1) === BULLET && masked.charCodeAt(LIMIT) === BULLET) {
    let end = head.length;
    while (end > 0 && head.charCodeAt(end - 1) === BULLET) end -= 1;
    head = head.slice(0, end);
  }
  if (endsWithHighSurrogate(head)) head = head.slice(0, -1);
  return head;
}

// ---- inputs ----

interface Secret {
  readonly name: string;
  readonly text: string;
}

const TELUGU_482913 = '\u0c6a\u0c6e\u0c68\u0c6f\u0c67\u0c69';
// Telugu digits U+0C66 to U+0C6F: 9999 8888 7777 6666, and a 13 digit run.
const TELUGU_CARD = [
  '\u0c6f'.repeat(4),
  '\u0c6e'.repeat(4),
  '\u0c6d'.repeat(4),
  '\u0c6c'.repeat(4),
].join(' ');
const TELUGU_13_RUN = `${TELUGU_482913}\u0c66\u0c6a\u0c6e\u0c68\u0c6f\u0c67\u0c69`;

const SECRETS: readonly Secret[] = [
  { name: 'otp', text: 'OTP 482913' },
  { name: 'card spaces', text: '9999 8888 7777 6666' },
  { name: 'card dashes and dots', text: '9999-8888.7777-6666' },
  { name: 'account 12 digits', text: 'account 410012345678' },
  { name: '13 digit run', text: '8765432109876' },
  { name: '20 digit run', text: '12345678901234567890' },
  { name: 'telugu otp', text: `OTP ${TELUGU_482913}` },
  { name: 'telugu card', text: TELUGU_CARD },
  { name: 'telugu 13 digit run', text: TELUGU_13_RUN },
];

const NO_SECRET: Secret = { name: 'none', text: '' };

/** Plain letters and spaces, no digits, `n` long, always ending in a space (so a keyword can follow). */
function filler(n: number): string {
  if (n <= 0) return '';
  const base = 'lorem ipsum dolor '.repeat(Math.ceil(n / 18) + 1);
  return `${base.slice(0, n - 1)} `;
}

const TAIL = ' end of message';

function scheduler(): Scheduler {
  return { after: () => () => undefined };
}

interface Outputs {
  readonly data: string;
  readonly userContent: string;
  readonly systemInstruction: string;
  readonly sent: string;
}

async function outputsOf(paste: string): Promise<Outputs> {
  const request = buildRequest(paste, 'en');
  const port = createFakePort([{ kind: 'answer', value: { amount: '5' } }]);
  await runExtraction(port, paste, 'en', { scheduler: scheduler() });
  expect(port.requests).toHaveLength(1);
  return {
    data: readData(request),
    userContent: request.userContent,
    systemInstruction: request.systemInstruction,
    sent: port.requests[0]?.text ?? '',
  };
}

function expectSafeText(
  label: string,
  out: string,
  paste: string,
  secretValues: ReadonlySet<number>,
): void {
  expect([label, 'secret digit values left', leakedValues(out, secretValues)]).toEqual([
    label,
    'secret digit values left',
    [],
  ]);
  expect([label, 'digit run under 7', longestDigitRun(out) < 7]).toEqual([
    label,
    'digit run under 7',
    true,
  ]);
  expect([label, 'at most 2000 units', out.length <= LIMIT]).toEqual([
    label,
    'at most 2000 units',
    true,
  ]);
  expect([label, 'no lone high surrogate', endsWithHighSurrogate(out)]).toEqual([
    label,
    'no lone high surrogate',
    false,
  ]);
  expect([label, 'whole mask tokens only', bulletRunsAreWholeTokens(out)]).toEqual([
    label,
    'whole mask tokens only',
    true,
  ]);
  expect([label, 'equals reference', out === reference(paste)]).toEqual([
    label,
    'equals reference',
    true,
  ]);
}

async function expectAllSafe(label: string, paste: string, secret: Secret): Promise<Outputs> {
  const values = valuesOf(secret.text);
  const outputs = await outputsOf(paste);
  expectSafeText(`${label} buildRequest data`, outputs.data, paste, values);
  expectSafeText(`${label} runExtraction text`, outputs.sent, paste, values);
  const request = `${label} request strings`;
  expect([request, outputs.userContent === DATA_LABEL + JSON.stringify(outputs.data)]).toEqual([
    request,
    true,
  ]);
  expect([request, 'user content', leakedValues(outputs.userContent, values)]).toEqual([
    request,
    'user content',
    [],
  ]);
  expect([request, 'system', outputs.systemInstruction === SYSTEM_INSTRUCTION]).toEqual([
    request,
    'system',
    true,
  ]);
  expect([request, 'system digits', leakedValues(outputs.systemInstruction, values)]).toEqual([
    request,
    'system digits',
    [],
  ]);
  return outputs;
}

async function expectIdempotent(label: string, outputs: Outputs): Promise<void> {
  const again = await outputsOf(outputs.data);
  expect([label, 'buildRequest again', again.data === outputs.data]).toEqual([
    label,
    'buildRequest again',
    true,
  ]);
  const second = await outputsOf(outputs.sent);
  expect([label, 'runExtraction again', second.sent === outputs.sent]).toEqual([
    label,
    'runExtraction again',
    true,
  ]);
}

// ---- fixed examples: the secret straddles index 2000 ----

test('evidence-extractor R5.1: a secret that straddles the cut leaves no digit, for fillers 1990 to 2000', async () => {
  for (const secret of SECRETS) {
    for (let n = 1990; n <= 2000; n += 1) {
      const paste = filler(n) + secret.text + TAIL;
      if (n === 1995) {
        // The secret starts before 2000 (1995 < LIMIT, a constant fact) and ends after 2000.
        expect(n + secret.text.length > LIMIT).toBe(true);
      }
      const label = `${secret.name} filler ${String(n)}`;
      const outputs = await expectAllSafe(label, paste, secret);
      await expectIdempotent(label, outputs);
    }
  }
}, 60_000);

test('evidence-extractor R5.1: an OTP with filler 1995 crosses the cut and is fully hidden', async () => {
  const paste = `${filler(1995)}OTP 482913${TAIL}`;
  const outputs = await expectAllSafe('otp 1995', paste, SECRETS[0] ?? NO_SECRET);
  expect(outputs.data.length).toBeLessThanOrEqual(LIMIT);
  expect(outputs.sent.length).toBeLessThanOrEqual(LIMIT);
  expect(outputs.data.includes('4')).toBe(false);
  expect(outputs.sent.includes('4')).toBe(false);
  expect(outputs.data.includes('OTP ')).toBe(true);
});

test('evidence-extractor R5.1: a 16 digit card chain cut in the middle leaves no digit', async () => {
  for (const text of ['9999 8888 7777 6666', '9999-8888.7777-6666']) {
    const paste = `${filler(1990)}${text}${TAIL}`;
    const outputs = await expectAllSafe(`chain ${text}`, paste, { name: 'chain', text });
    expect(longestDigitRun(outputs.data)).toBe(0);
    expect(longestDigitRun(outputs.sent)).toBe(0);
  }
});

// ---- a cut inside a mask token cuts before the token ----

test('evidence-extractor R5.1: a cut inside a mask token removes the whole token, never part of it', async () => {
  // OTP starts at 1996 - k, so the mask token holds k bullets before the cut (k = 0 to 4).
  for (let k = 0; k <= 4; k += 1) {
    const paste = `${filler(1996 - k)}OTP 482913${TAIL}`;
    const maskedFull = maskSensitive(paste).text;
    expect(maskedFull.slice(2000 - k, 2004 - k)).toBe(MASK);
    const outputs = await expectAllSafe(`token cut ${String(k)}`, paste, SECRETS[0] ?? NO_SECRET);
    const expectedEnd = k === 4 ? `OTP ${MASK}` : 'OTP ';
    expect([k, outputs.data.endsWith(expectedEnd)]).toEqual([k, true]);
    expect([k, outputs.sent.endsWith(expectedEnd)]).toEqual([k, true]);
    expect(outputs.data.length).toBe(k === 4 ? LIMIT : 1996 - k + 4);
  }
});

// ---- surrogate pairs ----

test('evidence-extractor R5.1: no surrogate pair is split at the cut', async () => {
  const plain = `${'a'.repeat(1999)}\u{1F600}tail`;
  const plainOut = await expectAllSafe('emoji plain', plain, NO_SECRET);
  expect(plainOut.data).toBe('a'.repeat(1999));
  expect(plainOut.sent).toBe('a'.repeat(1999));

  // An earlier secret shortens the masked text; pad so the high surrogate is at masked index 1999.
  const prefix = `${filler(1000)}OTP 482913 `;
  const pad = 'b'.repeat(LIMIT - 1 - maskSensitive(prefix).text.length);
  const shifted = `${prefix}${pad}\u{1F600}tail`;
  const maskedFull = maskSensitive(shifted).text;
  expect(maskedFull.charCodeAt(1999)).toBeGreaterThanOrEqual(0xd800);
  expect(maskedFull.charCodeAt(1999)).toBeLessThanOrEqual(0xdbff);
  const shiftedOut = await expectAllSafe('emoji after secret', shifted, SECRETS[0] ?? NO_SECRET);
  expect(shiftedOut.data.length).toBe(1999);
  expect(shiftedOut.sent.length).toBe(1999);
});

// ---- no secret: a plain cut ----

test('evidence-extractor R5.1: 3000 plain characters with no secret are cut to exactly 2000 units', async () => {
  const paste = 'ab '.repeat(1000);
  expect(paste.length).toBe(3000);
  const outputs = await expectAllSafe('plain 3000', paste, NO_SECRET);
  expect(outputs.data.length).toBe(LIMIT);
  expect(outputs.sent.length).toBe(LIMIT);
  expect(outputs.data).toBe(paste.slice(0, LIMIT));
  expect(outputs.sent).toBe(paste.slice(0, LIMIT));
});

test('evidence-extractor R5.1: edge pastes (empty, proto keys, -0, NaN, Infinity) match the reference', async () => {
  const pastes = [
    '',
    ' ',
    '__proto__',
    'constructor',
    '{"": {"__proto__": {}}}',
    '-0 NaN Infinity -Infinity',
    `x -0 y ${filler(1990)}OTP 482913${TAIL}`,
    '[[[[]]]]',
    '\u{1F600}'.repeat(1500),
    `${'\u{1F47B}'.repeat(999)}OTP 482913 ${'\u{1F47B}'.repeat(10)}`,
  ];
  for (const paste of pastes) {
    await expectAllSafe(`edge ${String(paste.length)}`, paste, SECRETS[0] ?? NO_SECRET);
  }
});

test('evidence-extractor R5.1: a 100,000 character paste is masked first and then cut', async () => {
  const pastes = [
    'x'.repeat(100_000),
    `OTP 482913 ${'x'.repeat(100_000)}`,
    `${filler(99_990)}OTP 482913`,
    `${filler(1995)}OTP 482913 ${'z'.repeat(100_000)}`,
    `${filler(1990)}9999 8888 7777 6666 ${'z'.repeat(100_000)}`,
  ];
  for (const [i, paste] of pastes.entries()) {
    const outputs = await expectAllSafe(`long ${String(i)}`, paste, SECRETS[0] ?? NO_SECRET);
    expect(outputs.data.length).toBeLessThanOrEqual(LIMIT);
    expect(outputs.sent.length).toBeLessThanOrEqual(LIMIT);
  }
}, 60_000);

// ---- property ----

const prefixArb = fc.constantFrom(
  '',
  '__proto__ ',
  'constructor ',
  'NaN -Infinity Infinity ',
  '\u{1F600} ',
  '\u0c30\u0c35\u0c3f ',
);
const secretArb = fc.constantFrom(NO_SECRET, ...SECRETS);
const tailArb = fc.constantFrom(
  '',
  TAIL,
  ' __proto__',
  ` \u{1F600}\u{1F600}${TAIL}`,
  ` ${'z'.repeat(100_000)}`,
);

test('evidence-extractor R5.1: for any filler near the cut and any secret, output equals the reference and leaks nothing', async () => {
  await fc.assert(
    fc.asyncProperty(
      prefixArb,
      fc.integer({ min: 1980, max: 2000 }),
      secretArb,
      tailArb,
      async (prefix, n, secret, tail) => {
        const paste = prefix + filler(n) + secret.text + tail;
        const outputs = await expectAllSafe(`property ${secret.name}`, paste, secret);
        await expectIdempotent(`property ${secret.name}`, outputs);
      },
    ),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R5.1: for any plain text with no secret, output is its first 2000 units less a lone high surrogate', async () => {
  const plain = fc
    .array(fc.constantFrom(...Array.from('abc def\u{1F600}\u0c30')), { maxLength: 40 })
    .map((a) => a.join(''));
  await fc.assert(
    fc.asyncProperty(plain, fc.integer({ min: 0, max: 3 }), async (unit, times) => {
      const paste = unit.repeat(times * 400);
      const outputs = await expectAllSafe('plain property', paste, NO_SECRET);
      expect(outputs.data).toBe(outputs.sent);
    }),
    fcConfig(),
  );
}, 60_000);
