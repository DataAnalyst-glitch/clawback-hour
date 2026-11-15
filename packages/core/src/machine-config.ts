// Machine config: the pack-derived input to core (foundation R10.11). Core never reads packs.
import { coreError, type CoreError } from './core-error';
import { err, ok, type Result } from './result';

export interface StepDef {
  readonly id: string;
  readonly critical: boolean;
  readonly requires: readonly string[];
}

export interface Helpline {
  readonly label: string;
  readonly number: string;
  readonly sourceUrl: string;
  readonly asOf: string;
}

export interface MachineConfig {
  readonly steps: readonly StepDef[];
  readonly helpline: Helpline;
}

const STEP_ID = /^[a-z0-9.-]{1,48}$/;
const HTTPS_URL = /^https:\/\/[^\s/?#]+[^\s]*$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const invalid = (path: string): Result<never, CoreError> =>
  err(coreError('E-CONFIG-INVALID', { path }));

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function nonEmpty(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function validDate(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  const m = DATE.exec(v);
  if (m === null) return false;
  const month = Number(m[2]);
  const day = Number(m[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

function readStep(raw: unknown): StepDef | null {
  if (!isRecord(raw)) return null;
  const { id, critical, requires } = raw;
  if (typeof id !== 'string' || !STEP_ID.test(id)) return null;
  if (typeof critical !== 'boolean') return null;
  if (!Array.isArray(requires)) return null;
  const reqs: string[] = [];
  for (const r of requires as unknown[]) {
    if (typeof r !== 'string') return null;
    reqs.push(r);
  }
  return { id, critical, requires: reqs };
}

/** True when following `requires` from any step can come back to it. */
function hasCycle(steps: readonly StepDef[]): boolean {
  const byId = new Map(steps.map((s) => [s.id, s]));
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string): boolean => {
    const seen = state.get(id);
    if (seen === 'visiting') return true;
    if (seen === 'done') return false;
    state.set(id, 'visiting');
    for (const next of byId.get(id)?.requires ?? []) if (visit(next)) return true;
    state.set(id, 'done');
    return false;
  };
  return steps.some((s) => visit(s.id));
}

/** Checks untrusted input and returns a fresh MachineConfig, or E-CONFIG-INVALID. */
export function validateMachineConfig(input: unknown): Result<MachineConfig, CoreError> {
  if (!isRecord(input)) return invalid('');
  const { steps: rawSteps, helpline: rawHelpline } = input;

  if (!Array.isArray(rawSteps) || rawSteps.length === 0) return invalid('steps');
  const steps: StepDef[] = [];
  for (const raw of rawSteps as unknown[]) {
    const step = readStep(raw);
    if (step === null) return invalid('steps');
    steps.push(step);
  }
  const ids = new Set(steps.map((s) => s.id));
  if (ids.size !== steps.length) return invalid('steps');
  if (steps.some((s) => s.requires.some((r) => !ids.has(r)))) return invalid('steps');
  if (hasCycle(steps)) return invalid('steps');
  if (!steps.some((s) => s.critical)) return invalid('steps');

  if (!isRecord(rawHelpline)) return invalid('helpline');
  const { label, number, sourceUrl, asOf } = rawHelpline;
  if (!nonEmpty(label)) return invalid('helpline.label');
  if (!nonEmpty(number)) return invalid('helpline.number');
  if (typeof sourceUrl !== 'string' || !HTTPS_URL.test(sourceUrl)) {
    return invalid('helpline.sourceUrl');
  }
  if (!validDate(asOf)) return invalid('helpline.asOf');

  return ok({ steps, helpline: { label, number, sourceUrl, asOf } });
}
