// evidence-extractor R9.1, R9.3 (task 2.2): the model ports that need no network: unavailable, drill and a
// scripted fake for tests. The real port is the placeholder in firebase-port.ts (19 Nov).
import { ModelError, type ModelPort, type ModelRequest } from './model-port';

type DrillName = 'ai-down' | 'slow';

/** Refuses every call with the kill-switch code, so the manual path is always offered. */
export function createUnavailableModel(): ModelPort {
  return {
    generate: () => Promise.reject(new ModelError('E-KILL-SWITCH')),
  };
}

/** Failure Drill ports: 'ai-down' refuses with the invalid-answer code, 'slow' never settles. */
export function createDrillModel(drill: DrillName): ModelPort {
  if (drill === 'ai-down') {
    return { generate: () => Promise.reject(new ModelError('E-AI-INVALID')) };
  }
  // 'slow': never answers, so the 8 second limit in runExtraction ends the wait.
  return { generate: () => new Promise<string>(() => undefined) };
}

export type FakeModelStep =
  | { kind: 'answer'; text: string }
  | { kind: 'reject'; error: unknown }
  | { kind: 'throw'; error: unknown }
  | { kind: 'hold' };

export interface FakeModel extends ModelPort {
  readonly requests: readonly ModelRequest[];
  readonly signals: readonly AbortSignal[];
}

const HOLD: FakeModelStep = { kind: 'hold' };

/** Scripted answers: call n uses step n; calls past the end repeat the last step; an empty script holds. */
export function createFakeModel(script: readonly FakeModelStep[]): FakeModel {
  const requests: ModelRequest[] = [];
  const signals: AbortSignal[] = [];
  return {
    requests,
    signals,
    generate(request, signal) {
      const index = requests.length;
      requests.push(request);
      signals.push(signal);
      const step = script[Math.min(index, script.length - 1)] ?? HOLD;
      switch (step.kind) {
        case 'answer':
          return Promise.resolve(step.text);
        case 'reject':
          return (async (): Promise<string> => {
            await Promise.resolve();
            throw step.error;
          })();
        case 'throw':
          throw step.error;
        case 'hold':
          return new Promise<string>(() => undefined);
      }
    },
  };
}
