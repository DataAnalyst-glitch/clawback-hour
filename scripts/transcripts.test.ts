import { deflateRawSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { buildTranscript, redact } from './transcripts.mjs';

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
    const line = 'Phone +91 90000 12345, UPI demo.user@demobank, card 0000 1111 2222 3333, UTR 000011112222.';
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
