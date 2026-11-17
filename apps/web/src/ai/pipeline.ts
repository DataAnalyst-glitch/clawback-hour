// evidence-extractor R5 to R8 (P4, P5, P7): request, model call, strict answer check, then per value the
// safety filter, cite-or-drop and the key map. Model errors are not caught here: they pass through as they
// are (R9.2). Counts only; no text is logged or kept (R7.3).
import { MASK_TOKEN } from '@clawback/core';
import type { Locale } from '@clawback/packs';
import { isProposable } from '../ritual/extraction-port';
import type { DetailKey } from '../ritual/details';
import { buildRequest, readData } from './build-request';
import { isCited } from './cite';
import type { ModelPort } from './model-port';
import { ALLOWED_KEYS, KEY_TO_DETAIL } from './schema';
import { validateAnswer } from './validate-answer';

export interface Report {
  readonly unknownKeys: number;
  readonly badValues: number;
  readonly uncited: number;
  readonly unsafe: number;
  readonly unmapped: number;
}

export type PipelineResult =
  | {
      readonly kind: 'proposed';
      readonly fields: Readonly<Partial<Record<DetailKey, string>>>;
      readonly report: Report;
    }
  | { readonly kind: 'invalid'; readonly report: Report };

function isUnsafe(value: string): boolean {
  return (
    value.includes(MASK_TOKEN) ||
    value.includes('://') ||
    value.includes('www.') ||
    value.includes('<') ||
    value.includes('>') ||
    !isProposable(value)
  );
}

export async function runPipeline(
  model: ModelPort,
  paste: string,
  locale: Locale,
  signal: AbortSignal,
): Promise<PipelineResult> {
  const request = buildRequest(paste, locale);
  const text = await model.generate(request, signal);
  const check = validateAnswer(text);
  if (check.kind === 'invalid') {
    return {
      kind: 'invalid',
      report: { unknownKeys: 0, badValues: 0, uncited: 0, unsafe: 0, unmapped: 0 },
    };
  }
  const data = readData(request);
  const kept: Partial<Record<DetailKey, string>> = {};
  let keptCount = 0;
  let uncited = 0;
  let unsafe = 0;
  let unmapped = 0;
  for (const key of ALLOWED_KEYS) {
    const value = check.fields[key];
    if (value === undefined) continue;
    if (isUnsafe(value)) {
      unsafe += 1;
    } else if (!isCited(value, data)) {
      uncited += 1;
    } else {
      const detail = KEY_TO_DETAIL[key];
      if (detail === undefined) {
        unmapped += 1;
      } else {
        kept[detail] = value;
        keptCount += 1;
      }
    }
  }
  const report: Report = {
    unknownKeys: check.unknownKeys,
    badValues: check.badValues,
    uncited,
    unsafe,
    unmapped,
  };
  return keptCount === 0 ? { kind: 'invalid', report } : { kind: 'proposed', fields: kept, report };
}
