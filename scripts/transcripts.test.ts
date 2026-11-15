import fc from 'fast-check';
import { deflateRawSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { buildTranscript, errorCode, MAX_ENTRY_BYTES, readZip, redact } from './transcripts.mjs';

// Fake secrets are assembled from parts so secret scanners do not flag this file.
const fake = {
  sk: 'sk' + '-' + 'FAKEFAKEFAKE1234567890',
  ghp: 'ghp' + '_' + 'FAKEFAKEFAKEFAKE1234567890',
  pat: 'github_pat' + '_' + 'FAKEFAKE1234567890_FAKE',
  akia: 'AKIA' + 'FAKEFAKEFAKE1234',
  xox: 'xoxb' + '-' + 'FAKE1234567890-FAKE',
  bearer: 'Bearer ' + 'FAKEtoken1234567890.abc',
  email: 'jane.doe' + '@' + 'example.com',
  hex: 'a1b2c3d4'.repeat(8),
};

const run = (input: string) => {
  const counter = { count: 0 };
  return { out: redact(input, counter), count: counter.count };
};

describe('transcripts redaction', () => {
  test.each([
    ['sk- key', fake.sk],
    ['ghp_ token', fake.ghp],
    ['github_pat_ token', fake.pat],
    ['AKIA key', fake.akia],
    ['xox token', fake.xox],
    ['Bearer token', fake.bearer],
    ['email', fake.email],
    ['long hex', fake.hex],
  ])('D93b: %s is redacted and counted', (_label, secret) => {
    const { out, count } = run(`before ${secret} after`);
    expect(out).not.toContain(secret.replace(/^Bearer /, ''));
    expect(out).toContain('[REDACTED');
    expect(out.startsWith('before ')).toBe(true);
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test.each([
    ['password', 'password: hunter2horse'],
    ['secret', 'my_secret = topvalue99'],
    ['api_key', 'api_key="abcd-efgh-ijkl"'],
  ])('D93b: anything after %s is redacted', (_label, line) => {
    const { out, count } = run(line);
    expect(out).toContain('[REDACTED]');
    expect(out).not.toMatch(/hunter2horse|topvalue99|abcd-efgh/);
    expect(count).toBe(1);
  });

  test('D93b: Windows user paths become C:\\Users\\USER', () => {
    const { out, count } = run('open C:\\Users\\ADMIN\\Documents\\x.ts and C:/Users/bob/y.ts');
    expect(out).toBe('open C:\\Users\\USER\\Documents\\x.ts and C:/Users/USER/y.ts');
    expect(count).toBe(2);
  });

  test('D93b: clean text is untouched and counts zero', () => {
    const { out, count } = run('Plain text with a short hex ab12 and no secrets.');
    expect(out).toBe('Plain text with a short hex ab12 and no secrets.');
    expect(count).toBe(0);
  });
});

// Minimal single-entry-per-file zip writer for the round trip test (CRC not checked by the reader).
function makeZip(entries: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(entries)) {
    const nameBuf = Buffer.from(name);
    const data = deflateRawSync(Buffer.from(text));
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(data.length, 18);
    lh.writeUInt32LE(Buffer.byteLength(text), 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    const local = Buffer.concat([lh, nameBuf, data]);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(data.length, 20);
    ch.writeUInt32LE(Buffer.byteLength(text), 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([ch, nameBuf]));
    locals.push(local);
    offset += local.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

describe('transcripts zip to markdown', () => {
  test('D93b: reads a zip, redacts, summarises tool results on one line', () => {
    const session = JSON.stringify({
      name: 'Foundation Task',
      model: 'auto',
      createdAt: '2026-11-13T10:00:00Z',
    });
    const messages = [
      { role: 'user', content: `use ${fake.sk} in C:\\Users\\ADMIN\\app` },
      {
        role: 'assistant',
        content: [
          { type: 'text', text: 'Reading file.' },
          { type: 'tool_use', name: 'read_file', input: { path: 'a.ts' } },
          { type: 'tool_result', content: `line1\nline2 ${fake.email}\n`.repeat(50) },
        ],
      },
    ]
      .map((m) => JSON.stringify(m))
      .join('\n');
    const zip = makeZip({
      'abc123/session.json': session,
      'abc123/messages.jsonl': messages,
    });
    const r = buildTranscript(zip, 'fallback');
    expect(r.fileName).toBe('2026-11-13-foundation-task.md');
    expect(r.messages).toBe(2);
    expect(r.redactions).toBeGreaterThanOrEqual(3);
    expect(r.markdown).toContain('Tool: `read_file`');
    expect(r.markdown).toContain('C:\\Users\\USER\\app');
    expect(r.markdown).not.toContain(fake.sk);
    expect(r.markdown).not.toContain(fake.email);
    expect(r.markdown).not.toContain('ADMIN');
    const resultLines = r.markdown.split('\n').filter((l) => l.startsWith('- Result:'));
    expect(resultLines).toHaveLength(1);
  });
});

// ---------- Personal identifier redaction (review finding F3, safety.md rule 1) ----------
// All values are clearly fake: 555-01xx US range, Ofcom drama UK range, 0000 runs, "demo" names.

/** Digits of the value's last six digits; if they survive in the output the value leaked. */
const tailDigits = (value: string): string => value.replace(/\D/g, '').slice(-6);

describe('transcripts redaction of personal identifiers (F3)', () => {
  test.each([
    ['Indian +91 with spaces', '+91 90000 12345'],
    ['Indian +91 no spaces', '+919000012345'],
    ['Indian 10-digit', '9000012345'],
    ['Indian 0-prefixed', '09000012345'],
    ['US with parentheses', '(555) 010-0123'],
    ['US with dashes', '555-010-0123'],
    ['US with +1', '+1 555 010 0123'],
    ['UK +44 international', '+44 7700 900123'],
    ['UK national', '07700 900123'],
  ])('D93b: phone number (%s) is redacted', (_label, phone) => {
    const { out, count } = run(`Call me on ${phone} today.`);
    expect(out).not.toContain(phone);
    expect(out.replace(/\D/g, '')).not.toContain(tailDigits(phone));
    expect(out).toContain('[REDACTED');
    expect(out.startsWith('Call me on ')).toBe(true);
    expect(out.endsWith(' today.')).toBe(true);
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test.each([
    ['name@bank handle', 'demo.user@demobank'],
    ['digits handle', '9000012345@demoupi'],
    ['hyphen handle', 'demo-user_1@demopay'],
  ])('D93b: UPI id (%s) is redacted', (_label, upi) => {
    const { out, count } = run(`Pay to ${upi} now`);
    expect(out).not.toContain(upi);
    expect(out).not.toMatch(/demobank|demoupi|demopay|demo\.user|demo-user/);
    expect(out).toContain('[REDACTED');
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test.each([
    ['9 digits', '000011112'],
    ['12 digits', '000011112222'],
    ['16 digit card, spaces', '0000 1111 2222 3333'],
    ['16 digit card, dashes', '0000-1111-2222-3333'],
    ['16 digit card, plain', '0000111122223333'],
    ['18 digits', '000011112222333344'],
    ['account, grouped by 4 with spaces', '0000 1111 2222'],
  ])('D93b: account or card-like number (%s) is redacted', (_label, num) => {
    const { out, count } = run(`DEMO account ${num} was used`);
    expect(out).not.toContain(num);
    expect(out.replace(/\D/g, '')).not.toContain(tailDigits(num));
    expect(out).toContain('[REDACTED');
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test.each([
    ['digits only, 12', 'UTR 000011112222'],
    ['digits only, 22', 'UTR: 0000111122223333444455'],
    ['alphanumeric, 18', 'UTR number HDFCR52026DEMO0001'],
    ['alphanumeric, 16', 'utr no. AXISN0000DEMO123'],
    ['reference with label', 'transaction reference 000011112222'],
  ])('D93b: UTR reference (%s) is redacted', (_label, text) => {
    const ref = /[A-Z0-9]{12,22}$/i.exec(text)?.[0] ?? '';
    expect(ref.length).toBeGreaterThanOrEqual(12);
    const { out, count } = run(`Reported: ${text}.`);
    expect(out).not.toContain(ref);
    expect(out).toContain('[REDACTED');
    expect(out.startsWith('Reported: ')).toBe(true);
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('D93b: several identifiers in one line are all removed', () => {
    const line =
      'Phone +91 90000 12345, UPI demo.user@demobank, card 0000 1111 2222 3333, UTR 000011112222.';
    const { out, count } = run(line);
    expect(out).not.toMatch(/90000 ?12345|demobank|1111 2222|000011112222/);
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test.each([
    ['year', 'In 2026 we shipped it.'],
    ['ISO date', 'Dated 2026-11-14 in the log.'],
    ['small amount', 'It cost Rs 4500 or 4,500 rupees.'],
    ['five digit amount', 'The loss was 25000 in total.'],
    ['helpline', 'Call 1930 or 14416 for help.'],
    ['version and task ids', 'See task 5.5, version 1.2.3, R14.1 and D93b.'],
    ['short commit hash', 'Fixed in b4e2836 and 2e41f8b.'],
    ['long ordinary word', 'Internationalization and incomprehensibilities are ordinary words.'],
    ['ordinary file name', 'See canonical-json.prop.test.ts for details.'],
    ['time of day', 'Meet at 10:30 on 14 Nov.'],
  ])('D93b: ordinary text (%s) is not over-redacted', (_label, text) => {
    const { out, count } = run(text);
    expect(out).toBe(text);
    expect(count).toBe(0);
  });
});

// ---------- Re-review additions (D93b) ----------

const zipWith = (messages: unknown[], session: Record<string, unknown> = {}): Buffer =>
  makeZip({
    'abc/session.json': JSON.stringify({
      name: 'Review Task',
      model: 'auto',
      createdAt: '2026-11-13T10:00:00Z',
      ...session,
    }),
    'abc/messages.jsonl': messages.map((m) => JSON.stringify(m)).join('\n'),
  });

describe('transcripts error code never comes from the message', () => {
  const MARKER = 'FAKEMARKER-7781';

  test('D93b re-review: errorCode returns a fixed code and leaks no input text', () => {
    const inputs: unknown[] = [
      new Error('E-ZIP-INVALID: secret text 9000012345'),
      new SyntaxError('Unexpected token } in JSON at "demo.user@demobank"'),
      'not an Error',
    ];
    for (const input of inputs) {
      const code = errorCode(input);
      expect(code).toMatch(/^E-[A-Z0-9-]+$/);
      expect(code).not.toContain('9000012345');
      expect(code).not.toContain('secret');
      expect(code).not.toContain('demobank');
      expect(code).not.toContain('not an Error');
    }
  });

  test('D93b re-review: an Error whose message holds a marker maps to E-TRANSCRIPT-PARSE', () => {
    expect(errorCode(new Error(`${MARKER} broke`))).toBe('E-TRANSCRIPT-PARSE');
    expect(errorCode(new SyntaxError(`Unexpected token in "${MARKER}"`))).toBe(
      'E-TRANSCRIPT-PARSE',
    );
  });

  test('D93b re-review: invalid JSON line throws and its code carries no marker', () => {
    const zip = makeZip({
      'abc/session.json': JSON.stringify({ name: 'Bad', createdAt: '2026-11-13T10:00:00Z' }),
      'abc/messages.jsonl': `{"role":"user", ${MARKER} }`,
    });
    let thrown: unknown;
    try {
      buildTranscript(zip, 'fallback');
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeDefined();
    const code = errorCode(thrown);
    expect(code).toBe('E-TRANSCRIPT-PARSE');
    expect(code).not.toContain(MARKER);
  });
});

describe('transcripts redact before truncate', () => {
  test('D93b re-review: a number straddling the 160-char Result cut does not leak its head', () => {
    // 154 filler chars + 12 digits: a cut before redaction would leave '000011' behind.
    const text = 'x'.repeat(154) + '000011112222';
    const r = buildTranscript(
      zipWith([
        {
          role: 'assistant',
          content: [{ type: 'tool_result', content: text }],
        },
      ]),
      'fallback',
    );
    expect(r.markdown).not.toContain('000011');
    expect(r.markdown).not.toContain('112222');
    // The marker itself may be cut by the 160 limit, so the count proves the number was redacted.
    expect(r.redactions).toBeGreaterThanOrEqual(1);
  });

  test('D93b re-review: a UPI id straddling the 120-char tool input cut does not leak its head', () => {
    // JSON.stringify gives {"path":"<pad>demo.user@demobank"}; the prefix is 9 chars, so the id
    // starts at offset 108 and a raw cut at 120 would leave 'demo.user@de'.
    const input = { path: 'x'.repeat(99) + 'demo.user@demobank' };
    expect(JSON.stringify(input).indexOf('demo.user@demobank')).toBe(108);
    const r = buildTranscript(
      zipWith([
        {
          role: 'assistant',
          content: [{ type: 'tool_use', name: 'read_file', input }],
        },
      ]),
      'fallback',
    );
    expect(r.markdown).not.toContain('demobank');
    expect(r.markdown).not.toContain('demo.user');
    expect(r.redactions).toBeGreaterThanOrEqual(1);
  });
});

describe('transcripts file name, PAN and IFSC', () => {
  test('D93b re-review: file name is built from the redacted session name', () => {
    const r = buildTranscript(
      zipWith([{ role: 'user', content: 'hello' }], {
        name: 'Case 9000012345 demo.user@demobank',
        createdAt: '2026-11-13T10:00:00Z',
      }),
      'fallback',
    );
    expect(r.fileName).toMatch(/^2026-11-13-[a-z0-9-]+\.md$/);
    expect(r.fileName).not.toContain('9000012345');
    expect(r.fileName).not.toContain('demobank');
    expect(r.fileName).not.toContain('demo-user');
    expect(r.fileName).not.toContain('demo.user');
  });

  test.each([
    ['PAN upper case', 'PAN ABCDE1234F noted', 'ABCDE1234F'],
    ['PAN lower case', 'PAN abcde1234f noted', 'abcde1234f'],
    ['IFSC upper case', 'IFSC DEMO0ABC123 used', 'DEMO0ABC123'],
    ['IFSC lower case', 'IFSC demo0abc123 used', 'demo0abc123'],
  ])('D93b re-review: %s is redacted and counted', (_label, text, value) => {
    const { out, count } = run(text);
    expect(out.toLowerCase()).not.toContain(value.toLowerCase());
    expect(out).toContain('[REDACTED');
    expect(out.endsWith(text.endsWith('noted') ? ' noted' : ' used')).toBe(true);
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test.each([
    ['PAN-like near misses', 'See ABCDE-1234 and TASK1234F'],
    ['IFSC-like near misses', 'Version DEMO0 and ABCD0AB are short'],
    ['IFSC shape inside a long word', 'The word FOUNDATION0ABCDEF is ordinary.'],
    ['PAN shape inside a long word', 'The id ABCDEFGHIJ1234K is ordinary.'],
  ])('D93b re-review: ordinary text (%s) is not over-redacted', (_label, text) => {
    const { out, count } = run(text);
    expect(out).toBe(text);
    expect(count).toBe(0);
  });
});

// ---------- Fix pass F1: digits of any script, grouped numbers, non-text blocks (NW12-05 to 07) ----------

// Code points of the digit zero in several scripts. Each script has ten consecutive decimal digits.
const ZEROS = [
  0x30, // ASCII
  0x660, // Arabic-Indic
  0x6f0, // Extended Arabic-Indic
  0x966, // Devanagari (Hindi)
  0x9e6, // Bengali
  0xbe6, // Tamil
  0xc66, // Telugu
  0xce6, // Kannada
  0xe50, // Thai
  0xff10, // Fullwidth
];
const digitIn = (zero: number) => fc.nat(9).map((d) => String.fromCodePoint(zero + d));
// One digit from a random script; the script can change inside one number.
const anyDigit = fc.constantFrom(...ZEROS).chain(digitIn);
const SEPARATORS = ['', '', ' ', '-', '.', ' - ', ') ', ' (', '-(', '. ', '  '];
const separator = fc.constantFrom(...SEPARATORS);

/** Nine or more digits, with 0 to 3 separator characters between any two digits. */
const groupedNumber = fc
  .integer({ min: 9, max: 22 })
  .chain((n) =>
    fc.tuple(
      fc.array(anyDigit, { minLength: n, maxLength: n }),
      fc.array(separator, { minLength: n, maxLength: n }),
    ),
  )
  .map(([digits, seps]) =>
    digits.map((d, i) => d + (i < digits.length - 1 ? (seps[i] ?? '') : '')).join(''),
  );

/** True if, after dropping the separator characters, nine decimal digits of any script remain in a row. */
const hasNineDigits = (s: string): boolean => /\p{Nd}{9}/u.test(s.replace(/[\s.\-()]/gu, ''));

describe('transcripts redaction of digits in any script (F1)', () => {
  test('D93b: no output holds a run of 9 or more decimal digits of any script, with or without separators', () => {
    fc.assert(
      fc.property(groupedNumber, (num) => {
        const { out, count } = run(`Call me on ${num} today, thanks.`);
        expect(hasNineDigits(out), out).toBe(false);
        expect(out.startsWith('Call me on ')).toBe(true);
        expect(out.endsWith(' today, thanks.')).toBe(true);
        expect(count).toBeGreaterThanOrEqual(1);
      }),
      fcConfig(),
    );
  });

  test('D93b: a number with letters, quotes or JSON around it is still removed', () => {
    fc.assert(
      fc.property(
        groupedNumber,
        fc.constantFrom('"', "'", ':', '=', '(', '[', '{'),
        (num, edge) => {
          const { out } = run(`x${edge}${num}${edge === '(' ? ')' : ''} y`);
          expect(hasNineDigits(out), out).toBe(false);
        },
      ),
      fcConfig(),
    );
  });

  test.each([
    ['Telugu digits, 10', '౯౦౦౦౦ ౧౨౩౪౫'],
    ['Telugu digits, plain 12', '౦౦౦౦౧౧౧౧౨౨౨౨'],
    ['Devanagari digits, 10', '९०००० १२३४५'],
    ['Arabic-Indic digits, 10', '٩٠٠٠٠١٢٣٤٥'],
    ['fullwidth digits, 10', '９００００１２３４５'],
    ['mixed ASCII and Telugu', '90000 ౧౨౩౪౫'],
    ['dots', '90000.12345'],
    ['parentheses and dashes', '(555) 010-0123'],
    ['dashes only, 12', '0000-1111-2222'],
    ['US with dots', '555.010.0123'],
  ])('D93b: %s is redacted', (_label, num) => {
    const { out, count } = run(`Note ${num} end`);
    expect(hasNineDigits(out), out).toBe(false);
    expect(out.startsWith('Note ')).toBe(true);
    expect(out.endsWith(' end')).toBe(true);
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test.each([
    ['Telugu year', 'సంవత్సరం ౨౦౨౬ లో'],
    ['Telugu short amount', 'ధర ౪౫౦౦ రూపాయలు'],
    ['eight digits in a date', 'Dated 2026-11-14 in the log.'],
  ])('D93b: short numbers (%s) are not over-redacted', (_label, text) => {
    const { out, count } = run(text);
    expect(out).toBe(text);
    expect(count).toBe(0);
  });
});

describe('transcripts non-text blocks (F1)', () => {
  const RAW = 'FAKEBLOCKDATA-7790';

  test('D93b: an image or unknown block becomes a one-line label and its raw JSON is never dumped', () => {
    const r = buildTranscript(
      zipWith([
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Look at this.' },
            { type: 'image', source: { type: 'base64', data: RAW } },
            { type: 'we ird/type!', blob: RAW },
            { blob: RAW },
          ],
        },
      ]),
      'fallback',
    );
    expect(r.markdown).toContain('Look at this.');
    expect(r.markdown).toContain('[non-text block: image]');
    expect(r.markdown.match(/\[non-text block: unknown\]/g)).toHaveLength(2);
    expect(r.markdown).not.toContain(RAW);
    expect(r.markdown).not.toContain('base64');
    expect(r.markdown).not.toContain('{"');
  });

  test('D93b: a non-text block inside a tool result is also a label, not JSON', () => {
    const r = buildTranscript(
      zipWith([
        {
          role: 'assistant',
          content: [{ type: 'tool_result', content: [{ type: 'document', data: RAW }] }],
        },
      ]),
      'fallback',
    );
    expect(r.markdown).toContain('[non-text block: document]');
    expect(r.markdown).not.toContain(RAW);
  });
});

describe('transcripts zip size limit (NW12-15)', () => {
  test('D93b: an entry that unpacks past the limit is refused with E-ZIP-TOO-LARGE and a fixed code', () => {
    // 5000 zeros deflate to a few bytes but unpack to 5000, over a limit of 1000.
    const zip = makeZip({ 'abc/session.json': '0'.repeat(5000) });
    let thrown: unknown;
    try {
      readZip(zip, 1000);
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).toMatch(/^E-ZIP-TOO-LARGE/);
    expect(errorCode(thrown)).toBe('E-TRANSCRIPT-PARSE');
  });

  test('D93b: an entry exactly at the limit is still read', () => {
    const zip = makeZip({ 'abc/session.json': '0'.repeat(1000) });
    expect(readZip(zip, 1000).get('abc/session.json')?.length).toBe(1000);
  });

  test('D93b: the default limit is 64 MiB and normal files are read under it', () => {
    expect(MAX_ENTRY_BYTES).toBe(64 * 1024 * 1024);
    const zip = makeZip({ 'abc/session.json': '{}' });
    expect(readZip(zip).get('abc/session.json')?.toString('utf8')).toBe('{}');
  });
});
