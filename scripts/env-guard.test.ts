import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { REQUIRED_NAMES, checkEnvExample, checkTrackedFiles } from './env-guard.mjs';

// Oracle for R6.3 (owner decision Option B, 15 Nov 2026): a key-like marker anywhere in a value, also inside
// `<...>`, makes it key-like. Written here from the rule, not by calling the guard.
const KEY_MARKERS = ['sk-', 'AKIA', 'ghp_'];
const looksKeyLike = (s: string): boolean => KEY_MARKERS.some((m) => s.includes(m));

// Each generated value carries a tag; the expectation comes from the tag (the rule), not the guard.
// A placeholder is labelled valid only if the oracle finds no key-like marker in it (for example `<task-b>`
// contains `sk-` and so is labelled invalid).
const value = fc.oneof(
  fc.constant({ v: '', valid: true }),
  fc.array(fc.stringMatching(/^[a-z]{1,6}$/), { minLength: 1, maxLength: 4 }).map((w) => {
    const v = `<${w.join('-')}>`;
    return { v, valid: !looksKeyLike(v) };
  }),
  fc.stringMatching(/^[a-z0-9]{1,20}$/).map((s) => ({ v: s, valid: false })),
  fc.stringMatching(/^[A-Za-z0-9]{20,40}$/).map((s) => ({ v: `sk-${s}`, valid: false })),
  fc.stringMatching(/^[A-Z0-9]{16}$/).map((s) => ({ v: `AKIA${s}`, valid: false })),
  fc.stringMatching(/^[A-Za-z0-9]{36}$/).map((s) => ({ v: `ghp_${s}`, valid: false })),
  fc.stringMatching(/^[A-Za-z0-9+/]{32,48}$/).map((s) => ({ v: `<${s}>`, valid: false })),
);

const required = REQUIRED_NAMES.map((n) => `${n}=`).join('\n');

describe('env guard', () => {
  test('foundation R6.3: a value is accepted iff empty or <placeholder> and not key-like', () => {
    fc.assert(
      fc.property(fc.array(value, { maxLength: 6 }), (values) => {
        const lines = values.map((x, i) => `EXTRA_${String(i)}=${x.v}`);
        const text = `# group\n${required}\n\n${lines.join('\n')}\n`;
        const problems = checkEnvExample(text);
        const bad = values.filter((x) => !x.valid).length;
        expect(problems).toHaveLength(bad);
      }),
      fcConfig(),
    );
  });

  // regression: seed -2006174012, counterexample <sk-a>, owner decision Option B, 15 Nov 2026
  test('foundation R6.3: a key-like marker inside <...> is rejected', () => {
    for (const v of ['<sk-a>', '<AKIA-x>', '<ghp_x>']) {
      const problems = checkEnvExample(`${required}\nEXTRA_0=${v}\n`);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain('EXTRA_0');
    }
    expect(checkEnvExample(`${required}\nEXTRA_0=<plain-name>\n`)).toEqual([]);
  });

  test('foundation R6.3: problems name the line and never print the value', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Za-z0-9]{24,40}$/), (secret) => {
        const problems = checkEnvExample(`${required}\nAI_X=sk-${secret}\n`);
        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('GATE-ENV');
        expect(problems[0]).toContain('AI_X');
        expect(problems.join('\n')).not.toContain(secret);
      }),
      fcConfig(),
    );
  });

  test('foundation R6.2: every required name must be listed', () => {
    expect(checkEnvExample(`${required}\n`)).toEqual([]);
    const missing = checkEnvExample('AI_PROVIDER_API_KEY=\n');
    expect(missing.length).toBe(REQUIRED_NAMES.length - 1);
    expect(missing.every((p) => p.startsWith('GATE-ENV'))).toBe(true);
  });

  test('foundation R6.1: a line that is not NAME= or a comment fails', () => {
    expect(checkEnvExample(`${required}\nlowercase=\nexport X=\n`)).toHaveLength(2);
  });

  test('foundation R6.4: a tracked .env or .env.* file fails; .env.example passes', () => {
    expect(checkTrackedFiles(['.env.example', 'README.md', 'apps/web/.env.example'])).toEqual([]);
    expect(checkTrackedFiles(['.env'])).toEqual(['GATE-ENV tracked secret file: .env']);
    expect(checkTrackedFiles(['apps/web/.env.local', 'x/.env.production'])).toEqual([
      'GATE-ENV tracked secret file: apps/web/.env.local',
      'GATE-ENV tracked secret file: x/.env.production',
    ]);
    expect(checkTrackedFiles(['docs/env.md', 'my.env.ts'])).toEqual([]);
  });

  test('foundation R6.4: names are compared case-insensitively; .envrc and names ending in .env fail', () => {
    const bad = ['.ENV', 'a/.Env.Local', 'x/.ENVRC', '.envrc', 'config/secrets.env', 'a/PROD.ENV'];
    expect(checkTrackedFiles(bad)).toEqual(bad.map((p) => `GATE-ENV tracked secret file: ${p}`));
    expect(checkTrackedFiles(['.ENV.EXAMPLE', 'a/.Env.Example'])).toEqual([]);
  });

  test('foundation R6.4: any case of .env, .env.<name> or .envrc under any folder fails, .env.example never', () => {
    const style = fc.constantFrom(
      (s: string) => s,
      (s: string) => s.toUpperCase(),
      (s: string) =>
        Array.from(s)
          .map((c, i) => (i % 2 ? c.toUpperCase() : c))
          .join(''),
    );
    const dir = fc.array(fc.stringMatching(/^[a-z]{1,6}$/), { maxLength: 3 });
    fc.assert(
      fc.property(
        dir,
        fc.constantFrom('.env', '.env.local', '.env.prod', '.envrc', 'secrets.env'),
        style,
        (d, base, f) => {
          const path = [...d, f(base)].join('/');
          expect(checkTrackedFiles([path])).toEqual([`GATE-ENV tracked secret file: ${path}`]);
          const ok = [...d, f('.env.example')].join('/');
          expect(checkTrackedFiles([ok])).toEqual([]);
        },
      ),
      fcConfig(),
    );
  });
});
