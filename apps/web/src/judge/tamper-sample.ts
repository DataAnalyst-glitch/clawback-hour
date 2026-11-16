// judge-board R3.1 to R3.5 (task 3.1): the tamper demo on the fictional sample case. The sample is bundled, so
// nothing is fetched. Input that is not a valid, non-empty log gives "invalid" and carries no input text. Pure.
import { parseLog } from '@clawback/core';
import sample from '../../../../demo/cases/hero-golden-hour.json';
import { runTamperDemo } from '../case/tamper-copy';

export type SampleTamper =
  | { readonly kind: 'invalid' }
  | {
      readonly kind: 'done';
      readonly events: number;
      readonly copyPasses: boolean;
      readonly originalPasses: boolean;
    };

export function runSampleTamperOf(raw: unknown): SampleTamper {
  if (typeof raw !== 'object' || raw === null || !Object.hasOwn(raw, 'log')) {
    return { kind: 'invalid' };
  }
  const log: unknown = Reflect.get(raw, 'log');
  const parsed = parseLog(log);
  if (!parsed.ok) return { kind: 'invalid' };
  const demo = runTamperDemo(parsed.value);
  if (demo.kind === 'empty') return { kind: 'invalid' };
  return {
    kind: 'done',
    events: parsed.value.length,
    copyPasses: demo.copyPasses,
    originalPasses: demo.originalPasses,
  };
}

export function runSampleTamper(): SampleTamper {
  return runSampleTamperOf(sample);
}
