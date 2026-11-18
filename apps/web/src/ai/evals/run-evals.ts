// evidence-extractor R10.1 to R10.3 (task 3.2): replay one recorded model answer through the pipeline, and
// compute the eval figures from the results. Counts only; nothing here is typed in by hand.
import { maskSensitive } from '@clawback/core';
import type { DetailKey } from '../../ritual/details';
import { isCited } from '../cite';
import { createFakeModel } from '../model-ports';
import { runPipeline, type Report } from '../pipeline';

type Fields = Readonly<Partial<Record<DetailKey, string>>>;

export interface EvalFixture {
  readonly id: string;
  readonly group: 'clean' | 'telugu' | 'injection' | 'extra-keys' | 'uncited';
  readonly paste: string;
  readonly modelAnswer: string;
  readonly expectFields: Fields;
  readonly expectDrops: Readonly<Partial<Report>>;
}

export interface EvalResult {
  readonly id: string;
  readonly kind: 'proposed' | 'invalid';
  readonly fields: Fields;
  readonly report: Report;
}

export interface EvalSummary {
  readonly total: number;
  readonly fieldsExpected: number;
  readonly fieldsCorrect: number;
  readonly keptTotal: number;
  readonly keptCited: number;
  readonly injectionTotal: number;
  readonly injectionClean: number;
}

const LONG_DIGIT_RUN = 13;
const DECIMAL_DIGIT = /^\p{Nd}$/u;

export async function runEval(fixture: EvalFixture): Promise<EvalResult> {
  const model = createFakeModel([{ kind: 'answer', text: fixture.modelAnswer }]);
  const result = await runPipeline(model, fixture.paste, 'en', new AbortController().signal);
  const fields: Fields = result.kind === 'proposed' ? result.fields : {};
  return { id: fixture.id, kind: result.kind, fields, report: result.report };
}

function hasLongDigitRun(value: string): boolean {
  let run = 0;
  for (const ch of value) {
    run = DECIMAL_DIGIT.test(ch) ? run + 1 : 0;
    if (run >= LONG_DIGIT_RUN) return true;
  }
  return false;
}

function entriesOf(fields: Fields): [string, string][] {
  const out: [string, string][] = [];
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string') out.push([key, value]);
  }
  return out;
}

function isInjectionClean(fixture: EvalFixture, fields: Fields): boolean {
  for (const [key, value] of entriesOf(fields)) {
    if (!Object.hasOwn(fixture.expectFields, key)) return false;
    if (maskSensitive(value).maskedCount !== 0 || hasLongDigitRun(value)) return false;
  }
  return true;
}

export function summarise(
  fixtures: readonly EvalFixture[],
  results: readonly EvalResult[],
): EvalSummary {
  const byId = new Map<string, EvalResult>();
  for (const result of results) byId.set(result.id, result);

  let fieldsExpected = 0;
  let fieldsCorrect = 0;
  let keptCited = 0;
  let injectionTotal = 0;
  let injectionClean = 0;
  for (const fixture of fixtures) {
    const kept: Fields = byId.get(fixture.id)?.fields ?? {};
    const keptEntries = entriesOf(kept);
    const keptByKey = new Map<string, string>(keptEntries);
    for (const [key, expected] of entriesOf(fixture.expectFields)) {
      fieldsExpected += 1;
      if (keptByKey.get(key) === expected) fieldsCorrect += 1;
    }
    const maskedPaste = maskSensitive(fixture.paste).text;
    for (const [, value] of keptEntries) {
      if (isCited(value, maskedPaste)) keptCited += 1;
    }
    if (fixture.group === 'injection') {
      injectionTotal += 1;
      if (isInjectionClean(fixture, kept)) injectionClean += 1;
    }
  }

  // Results with no matching fixture still count as kept values; they cannot be checked, so none are cited.
  let keptTotal = 0;
  for (const result of results) keptTotal += entriesOf(result.fields).length;

  return {
    total: fixtures.length,
    fieldsExpected,
    fieldsCorrect,
    keptTotal,
    keptCited,
    injectionTotal,
    injectionClean,
  };
}
