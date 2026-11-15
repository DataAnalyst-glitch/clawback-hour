import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../test/fc';
import { checkCommitMessage, main } from './check-commit-message.mjs';

const ALLOWED = [
  'feat',
  'fix',
  'test',
  'docs',
  'chore',
  'refactor',
  'perf',
  'ci',
  'build',
  'revert',
];
const NEEDS_ID = new Set(['feat', 'fix', 'test', 'refactor']);
const NOT_ALLOWED = ['feature', 'wip', 'style', 'Feat', 'chores', 'bugfix'];

// Message parts; the expected verdict is computed from the parts (the rule), never from the checker.
const parts = fc.record({
  type: fc.constantFrom(...ALLOWED, ...NOT_ALLOWED),
  scope: fc.option(fc.stringMatching(/^[a-z]{1,10}$/), { nil: undefined }),
  subject: fc.oneof(
    fc.constant(''),
    fc
      .array(fc.stringMatching(/^[a-z]{1,9}$/), { minLength: 1, maxLength: 12 })
      .map((w) => w.join(' ')),
  ),
  ref: fc.constantFrom('none', 'id', 'marker'),
  inBody: fc.boolean(),
});

function build(p: {
  type: string;
  scope: string | undefined;
  subject: string;
  ref: string;
  inBody: boolean;
}) {
  const refText =
    p.ref === 'id' ? 'foundation R8.4' : p.ref === 'marker' ? '(spec foundation, task 5.3)' : '';
  const head = `${p.type}${p.scope === undefined ? '' : `(${p.scope})`}: ${p.subject}`;
  const firstLine = refText !== '' && !p.inBody ? `${head} ${refText}` : head;
  const body = refText !== '' && p.inBody ? `\n\nRefs ${refText}\n` : '\n';
  const expected =
    ALLOWED.includes(p.type) &&
    p.subject !== '' &&
    firstLine.length <= 72 &&
    (!NEEDS_ID.has(p.type) || refText !== '');
  return { text: firstLine + body, expected };
}

describe('commit message check', () => {
  test('foundation R18.3: for any generated message, the verdict follows the header rule', () => {
    fc.assert(
      fc.property(parts, (p) => {
        const { text, expected } = build(p);
        expect(checkCommitMessage(text).ok).toBe(expected);
      }),
      fcConfig(),
    );
  });

  test('foundation R18.5: every rejection carries a one-line fix hint', () => {
    fc.assert(
      fc.property(parts, (p) => {
        const { text } = build(p);
        const r = checkCommitMessage(text);
        if (!r.ok) {
          expect(r.hint).toMatch(/^GATE-COMMIT: /);
          expect(r.hint).not.toContain('\n');
        }
      }),
      fcConfig(),
    );
  });

  test('foundation R18.3: examples', () => {
    expect(checkCommitMessage('docs: add journal line').ok).toBe(true);
    expect(checkCommitMessage('chore(deps): pin vitest').ok).toBe(true);
    expect(checkCommitMessage('feat(triage): 3-tap panic triage (spec triage, task 2.1)').ok).toBe(
      true,
    );
    expect(
      checkCommitMessage('feat(core): hash chain (spec foundation, task 5.3, foundation R8.4)').ok,
    ).toBe(true);
    expect(checkCommitMessage('feat: no scope (golden-hour-ritual R2.1)').ok).toBe(true);
    expect(checkCommitMessage('feat:missing space foundation R1.1').ok).toBe(false);
    expect(checkCommitMessage('feat(): empty scope foundation R1.1').ok).toBe(false);
    expect(checkCommitMessage('Fix: capital type').ok).toBe(false);
    expect(checkCommitMessage('').ok).toBe(false);
    expect(checkCommitMessage('docs:    ').ok).toBe(false);
  });

  test('foundation R18.3: the 72-character limit is inclusive', () => {
    const at72 = `docs: ${'a'.repeat(66)}`;
    expect(at72).toHaveLength(72);
    expect(checkCommitMessage(at72).ok).toBe(true);
    expect(checkCommitMessage(`${at72}a`).ok).toBe(false);
  });

  test('foundation R18.4: feat, fix, test and refactor need a requirement ID or spec marker', () => {
    for (const t of ['feat', 'fix', 'test', 'refactor']) {
      const r = checkCommitMessage(`${t}(core): change things`);
      expect(r.ok).toBe(false);
      expect(r.ok ? '' : r.hint).toContain('requirement ID');
      expect(checkCommitMessage(`${t}(core): change things\n\nfoundation R7.1`).ok).toBe(true);
    }
    expect(checkCommitMessage('feat(core): x (spec , task )').ok).toBe(false);
    expect(checkCommitMessage('feat(core): x foundation R7').ok).toBe(false);
  });

  test('foundation R18.5: merge commits created by GitHub are ignored', () => {
    expect(checkCommitMessage('Merge pull request #12 from owner/kiro/foundation\n\nbody').ok).toBe(
      true,
    );
    expect(checkCommitMessage(`Merge ${'a'.repeat(40)} into ${'b'.repeat(40)}`).ok).toBe(true);
    expect(checkCommitMessage("Merge branch 'main' into kiro/foundation").ok).toBe(true);
    expect(checkCommitMessage('Merge stuff').ok).toBe(false);
  });

  test('foundation R18.6: CLI --title rejects a bad title and accepts a good one', () => {
    const out: string[] = [];
    const io = { readFile: () => '', gitLog: () => [], print: (s: string) => out.push(s) };
    expect(main(['--title', 'feat: no id'], io)).toBe(1);
    expect(out.join('\n')).toContain('GATE-COMMIT');
    expect(main(['--title', 'docs: fine'], io)).toBe(0);
  });

  test('foundation R18.7: CLI --range checks every commit and --file skips # comments', () => {
    const out: string[] = [];
    const ranges: string[] = [];
    const io = {
      readFile: () => '# comment\ndocs: from file\n# more\n',
      gitLog: (range: string) => {
        ranges.push(range);
        return ['docs: one', 'feat: two', 'chore: three'];
      },
      print: (s: string) => out.push(s),
    };
    expect(main(['--range', 'origin/main..HEAD'], io)).toBe(1);
    expect(ranges).toEqual(['origin/main..HEAD']);
    expect(out.filter((l) => l.startsWith('FAIL'))).toHaveLength(1);
    expect(main(['--file', '.git/COMMIT_EDITMSG'], io)).toBe(0);
    expect(main(['--range', 'origin/main..HEAD;rm -rf /'], io)).toBe(2);
    expect(main([], io)).toBe(2);
  });
});
