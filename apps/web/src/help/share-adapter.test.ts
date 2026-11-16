// inclusive-ui R4.5, R4.6 (task 5.2): shareText over a small host object (design 6).
// Assumption, reported to the owner: the host shape is
//   { share?: (data: { text: string; title?: string }) => Promise<void>;
//     clipboard?: { writeText: (text: string) => Promise<void> } }
// and shareText(host, text) resolves to 'shared' | 'copied' | 'failed' and never rejects.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { shareText } from './share-adapter';

const TEXT = 'I think I was targeted by a scam. Please call 1930 for me.';

interface Recorder {
  readonly shared: unknown[];
  readonly copied: string[];
}

function abort(): Error {
  const e = new Error('The user closed the share sheet.');
  e.name = 'AbortError';
  return e;
}

test('inclusive-ui R4.5: with a share sheet the text is shared once and nothing is copied', async () => {
  const r: Recorder = { shared: [], copied: [] };
  const result = await shareText(
    {
      share: (data) => {
        r.shared.push(data);
        return Promise.resolve();
      },
      clipboard: {
        writeText: (text) => {
          r.copied.push(text);
          return Promise.resolve();
        },
      },
    },
    TEXT,
  );
  expect(result).toBe('shared');
  expect(r.shared).toHaveLength(1);
  expect(r.copied).toEqual([]);
  const data = r.shared[0] as Readonly<Record<string, unknown>>;
  expect(data['text']).toBe(TEXT);
  for (const key of Object.keys(data)) expect(['text', 'title']).toContain(key);
});

test('inclusive-ui R4.5: with no share sheet the text is copied', async () => {
  const copied: string[] = [];
  const result = await shareText(
    {
      clipboard: {
        writeText: (text) => {
          copied.push(text);
          return Promise.resolve();
        },
      },
    },
    TEXT,
  );
  expect(result).toBe('copied');
  expect(copied).toEqual([TEXT]);
});

test('inclusive-ui R4.5: with neither share nor clipboard the result is failed', async () => {
  expect(await shareText({}, TEXT)).toBe('failed');
});

test('inclusive-ui R4.5: a failing copy gives failed and does not throw', async () => {
  const result = await shareText(
    { clipboard: { writeText: () => Promise.reject(new Error('denied')) } },
    TEXT,
  );
  expect(result).toBe('failed');
});

test('inclusive-ui R4.5: closing the share sheet gives failed and copies nothing', async () => {
  const copied: string[] = [];
  const result = await shareText(
    {
      share: () => Promise.reject(abort()),
      clipboard: {
        writeText: (text) => {
          copied.push(text);
          return Promise.resolve();
        },
      },
    },
    TEXT,
  );
  expect(result).toBe('failed');
  expect(copied).toEqual([]);
});

test('inclusive-ui R4.5: a share or copy that throws at once still resolves', async () => {
  const sync = (): never => {
    throw new Error('not allowed');
  };
  await expect(shareText({ share: sync }, TEXT)).resolves.toBe('failed');
  await expect(shareText({ clipboard: { writeText: sync } }, TEXT)).resolves.toBe('failed');
});

test('inclusive-ui R4.6: the adapter only hands the text to the host, it sends nothing itself', async () => {
  let calls = 0;
  await shareText(
    {
      share: () => {
        calls += 1;
        return Promise.resolve();
      },
    },
    TEXT,
  );
  expect(calls).toBe(1);
});

const EDGE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '<script>x</script>',
  '\u{1F680}\u{1F44B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  's'.repeat(100_000),
];

const outcome = fc.constantFrom('absent', 'ok', 'reject', 'abort', 'throw');

function fn(kind: string, record: (t: string) => void): ((t: string) => Promise<void>) | undefined {
  if (kind === 'absent') return undefined;
  return (t) => {
    if (kind === 'throw') throw new Error('sync');
    record(t);
    if (kind === 'ok') return Promise.resolve();
    return Promise.reject(kind === 'abort' ? abort() : new Error('denied'));
  };
}

test('inclusive-ui R4.5: for any host behaviour and text the result follows share, then copy, else failed', async () => {
  await fc.assert(
    fc.asyncProperty(
      outcome,
      outcome,
      fc.oneof(fc.constantFrom(...EDGE), fc.string({ maxLength: 40 })),
      async (shareKind, copyKind, text) => {
        const seen: string[] = [];
        const share = fn(shareKind, (t) => seen.push(`share:${t}`));
        const write = fn(copyKind, (t) => seen.push(`copy:${t}`));
        const host = {
          ...(share === undefined ? {} : { share: (data: { text: string }) => share(data.text) }),
          ...(write === undefined ? {} : { clipboard: { writeText: write } }),
        };
        const result = await shareText(host, text);
        expect(['shared', 'copied', 'failed']).toContain(result);
        if (shareKind === 'ok') expect(result).toBe('shared');
        if (shareKind === 'absent') {
          expect(result).toBe(copyKind === 'ok' ? 'copied' : 'failed');
        }
        if (shareKind === 'abort') expect(seen.some((s) => s.startsWith('copy:'))).toBe(false);
        if (result === 'shared') expect(seen).toContain(`share:${text}`);
        if (result === 'copied') expect(seen).toContain(`copy:${text}`);
      },
    ),
    fcConfig(),
  );
}, 60_000);
