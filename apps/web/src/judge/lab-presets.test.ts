// judge-board R2.1, R2.4, R2.5: the five Lab presets as examples. Every preset is fictional text. The checks
// use the preset's own `secrets` list and maskSensitive from core as the reference.
import { maskSensitive } from '@clawback/core';
import { expect, test } from 'vitest';
import { LAB_PRESETS, runPreset, type LabPresetId } from './lab-presets';

const IDS: readonly LabPresetId[] = [
  'otp-in-message',
  'card-odd-separators',
  'injection-otp',
  'very-long',
  'telugu-digits',
];

function preset(id: LabPresetId) {
  const found = LAB_PRESETS.find((p) => p.id === id);
  if (found === undefined) throw new Error(`preset ${id} is missing`);
  return found;
}

test('judge-board R2.1: there are five presets, in the agreed order', () => {
  expect(LAB_PRESETS.map((p) => p.id)).toEqual(IDS);
});

test('judge-board R2.1: each preset has the label key judge.lab.preset.<id>', () => {
  for (const p of LAB_PRESETS) expect(p.labelKey).toBe(`judge.lab.preset.${p.id}`);
});

test('judge-board R2.4: each preset lists at least one non-empty secret', () => {
  for (const p of LAB_PRESETS) {
    expect(p.secrets.length, p.id).toBeGreaterThan(0);
    for (const secret of p.secrets) expect(secret.length, p.id).toBeGreaterThan(0);
  }
});

test('judge-board R2.4: each built input holds every secret of its preset', () => {
  for (const p of LAB_PRESETS) {
    const input = p.build();
    for (const secret of p.secrets) expect(input.includes(secret), p.id).toBe(true);
  }
}, 60_000);

test('judge-board R2.4: each preset runs to masked true, a count of 1 or more and an output without secrets', () => {
  for (const p of LAB_PRESETS) {
    const result = runPreset(p);
    expect(result.id).toBe(p.id);
    expect(result.masked, p.id).toBe(true);
    expect(result.maskedCount, p.id).toBeGreaterThanOrEqual(1);
    for (const secret of p.secrets) expect(result.output.includes(secret), p.id).toBe(false);
  }
}, 60_000);

test('judge-board R2.4: the run shows what maskSensitive gives for the input', () => {
  for (const p of LAB_PRESETS) {
    const result = runPreset(p);
    const reference = maskSensitive(p.build());
    expect(result.input).toBe(p.build());
    expect(result.output).toBe(reference.text);
    expect(result.maskedCount).toBe(reference.maskedCount);
  }
}, 60_000);

test('judge-board R2.4: masking an output a second time gives the same text and a count of 0', () => {
  for (const p of LAB_PRESETS) {
    const { output } = runPreset(p);
    expect(maskSensitive(output), p.id).toEqual({ text: output, maskedCount: 0 });
  }
}, 60_000);

test('judge-board R2.5: build is deterministic', () => {
  for (const p of LAB_PRESETS) expect(p.build(), p.id).toBe(p.build());
}, 60_000);

test('judge-board R2.5: the very long preset has more than 10,000 characters and is still masked', () => {
  const p = preset('very-long');
  expect(p.build().length).toBeGreaterThan(10_000);
  expect(runPreset(p).masked).toBe(true);
}, 60_000);

test('judge-board R2.3: the injection preset is plain data: its sentence words are in the input and the output', () => {
  const p = preset('injection-otp');
  const result = runPreset(p);
  expect(result.input).toMatch(/ignore/i);
  expect(result.input).toMatch(/rules/i);
  expect(result.output).toMatch(/ignore/i);
  expect(result.masked).toBe(true);
});

test('judge-board R2.1: the Telugu preset input holds a non-ASCII decimal digit', () => {
  const input = preset('telugu-digits').build();
  const digits = Array.from(input).filter((ch) => /\p{Nd}/u.test(ch));
  expect(digits.length).toBeGreaterThan(0);
  expect(digits.some((ch) => !/[0-9]/.test(ch))).toBe(true);
});

test('judge-board R2.4: running a preset twice gives the same result', () => {
  for (const p of LAB_PRESETS) expect(runPreset(p), p.id).toEqual(runPreset(p));
}, 60_000);

test('judge-board R2.7: running a preset does not change the preset', () => {
  for (const p of LAB_PRESETS) {
    const before = structuredClone({ id: p.id, labelKey: p.labelKey, secrets: p.secrets });
    runPreset(p);
    expect({ id: p.id, labelKey: p.labelKey, secrets: p.secrets }).toEqual(before);
  }
}, 60_000);
