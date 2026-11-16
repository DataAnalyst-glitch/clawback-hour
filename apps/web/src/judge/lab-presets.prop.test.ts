// judge-board R2.4, R2.5 (P1): runPreset against a reference written here. The reference is maskSensitive from
// core plus a plain "no secret left in the output" check. Presets built from generated text carry edge values
// (D105): empty text, -0 and NaN as text, __proto__ and constructor, emoji, Telugu, very long text.
import { maskSensitive } from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { LAB_PRESETS, runPreset, type LabPreset } from './lab-presets';

const TEXTS: readonly string[] = [
  '',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  '{"": 1}',
  '[]',
  '[[[[[[[[[[]]]]]]]]]]',
  '\u{1F47B} OTP 482913 \u{1F383}',
  'OTP 482913',
  'PIN: 1 2 3 4',
  'card 4000 0000 0000 0002 here',
  '\u0C13\u0C1F\u0C40\u0C2A\u0C40 \u0C67\u0C68\u0C69\u0C6A\u0C6B\u0C6C',
  'plain words only',
  'word '.repeat(20_000) + 'OTP 482913',
  'x'.repeat(100_000),
];

function asPreset(text: string, secrets: readonly string[]): LabPreset {
  return {
    id: 'very-long',
    labelKey: 'judge.lab.preset.very-long',
    secrets,
    build: () => text,
  };
}

const texts = fc.oneof(fc.constantFrom(...TEXTS), fc.string({ maxLength: 60 }));
const secretPicks = fc.array(fc.constantFrom('482913', '1 2 3 4', '4000 0000 0000 0002', 'x', ''), {
  maxLength: 3,
});

test('judge-board R2.4: P1 runPreset agrees with the reference for any text and secret list', () => {
  fc.assert(
    fc.property(texts, secretPicks, (text, secrets) => {
      const result = runPreset(asPreset(text, secrets));
      const reference = maskSensitive(text);
      expect(result.input).toBe(text);
      expect(result.output).toBe(reference.text);
      expect(result.maskedCount).toBe(reference.maskedCount);
      expect(result.masked).toBe(secrets.every((s) => !reference.text.includes(s)));
    }),
    fcConfig(),
  );
}, 60_000);

test('judge-board R2.4: P1 masking the output of any run again gives the same text and a count of 0', () => {
  fc.assert(
    fc.property(texts, (text) => {
      const { output } = runPreset(asPreset(text, []));
      expect(maskSensitive(output)).toEqual({ text: output, maskedCount: 0 });
    }),
    fcConfig(),
  );
}, 60_000);

test('judge-board R2.4: P1 a secret that is left in the output makes masked false', () => {
  fc.assert(
    fc.property(fc.constantFrom('plain', '__proto__', '\u{1F47B}', 'constructor'), (word) => {
      const result = runPreset(asPreset(`${word} text`, [word]));
      expect(result.output.includes(word)).toBe(true);
      expect(result.masked).toBe(false);
    }),
    fcConfig(),
  );
});

test('judge-board R2.4: P1 every bundled preset is masked with a count of 1 or more, for any pick', () => {
  fc.assert(
    fc.property(fc.constantFrom(...LAB_PRESETS), (p) => {
      const result = runPreset(p);
      expect(result.masked).toBe(true);
      expect(result.maskedCount).toBeGreaterThanOrEqual(1);
      for (const secret of p.secrets) expect(result.output.includes(secret)).toBe(false);
      expect(maskSensitive(result.output)).toEqual({ text: result.output, maskedCount: 0 });
    }),
    fcConfig(),
  );
}, 60_000);

test('judge-board R2.4: P1 fixed examples keep their answer', () => {
  for (const text of TEXTS) {
    const result = runPreset(asPreset(text, []));
    expect(result.output, String(text.length)).toBe(maskSensitive(text).text);
  }
}, 60_000);
