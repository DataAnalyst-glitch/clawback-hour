import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { REQUIRED_NAMES, checkEnvExample, checkTrackedFiles } from './env-guard.mjs';

// Each generated value carries a tag; the expectation comes from the tag (the rule), not the guard.
const value = fc.oneof(
  fc.constant({ v: '', valid: true }),
  fc
    .array(fc.stringMatching(/^[a-z]{1,6}$/), { minLength: 1, maxLength: 4 })
    .map((w) => ({ v: `<${w.join('-')}>`, valid: true })),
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
});
