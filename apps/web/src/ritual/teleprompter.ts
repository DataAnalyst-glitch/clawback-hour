// golden-hour-ritual R4.1, R4.2: the call script, filled with confirmed values exactly as entered.
// Each template gets only the one placeholder it needs. An error names the catalog key, never a value.
import { coreError, err, ok, type CoreError, type Helpline, type Result } from '@clawback/core';
import { formatMessage } from '@clawback/packs';
import { confirmedValue, type DetailKey, type Details } from './details';

export interface TeleprompterLine {
  readonly id: string;
  readonly text: string;
}

const PREFIX = 'ritual.teleprompter.';

type Source =
  | { readonly from: 'none' }
  | { readonly from: 'detail'; readonly key: DetailKey }
  | { readonly from: 'ack' }
  | { readonly from: 'helpline' };

const LINES: readonly {
  readonly id: string;
  readonly placeholder?: string;
  readonly source: Source;
}[] = [
  { id: 'intro', source: { from: 'none' } },
  { id: 'amount', placeholder: 'amount', source: { from: 'detail', key: 'amount' } },
  { id: 'when', placeholder: 'when', source: { from: 'detail', key: 'incidentTime' } },
  { id: 'reference', placeholder: 'reference', source: { from: 'detail', key: 'reference' } },
  { id: 'bank', placeholder: 'bank', source: { from: 'detail', key: 'bankOrApp' } },
  { id: 'beneficiary', placeholder: 'beneficiary', source: { from: 'detail', key: 'beneficiary' } },
  { id: 'ack', placeholder: 'ack', source: { from: 'ack' } },
  { id: 'helpline', placeholder: 'helpline', source: { from: 'helpline' } },
];

export function buildTeleprompter(input: {
  catalog: Readonly<Record<string, string>>;
  helpline: Helpline;
  details: Details;
  ackRef?: string;
}): Result<readonly TeleprompterLine[], CoreError> {
  const out: TeleprompterLine[] = [];
  for (const line of LINES) {
    let value: string | undefined;
    switch (line.source.from) {
      case 'none':
        value = '';
        break;
      case 'detail':
        value = confirmedValue(input.details, line.source.key);
        break;
      case 'ack':
        value = input.ackRef;
        break;
      case 'helpline':
        value = input.helpline.number;
        break;
    }
    if (value === undefined) continue;

    const catalogKey = PREFIX + line.id;
    const template = Object.hasOwn(input.catalog, catalogKey)
      ? input.catalog[catalogKey]
      : undefined;
    if (template === undefined) return err(coreError('E-CONFIG-INVALID', { path: catalogKey }));

    const params: Record<string, string> = {};
    if (line.placeholder !== undefined) params[line.placeholder] = value;
    const text = formatMessage(template, params);
    if (!text.ok) return err(coreError('E-CONFIG-INVALID', { path: catalogKey }));
    out.push({ id: line.id, text: text.value });
  }
  return ok(out);
}

/**
 * Fallback when buildTeleprompter fails with E-CONFIG-INVALID (review finding 15): one line per confirmed value
 * and the helpline. The text is the raw value, with no template and no intro. Ids and order match buildTeleprompter.
 */
export function plainTeleprompterLines(input: {
  helpline: Helpline;
  details: Details;
  ackRef?: string;
}): readonly TeleprompterLine[] {
  const out: TeleprompterLine[] = [];
  for (const line of LINES) {
    let text: string | undefined;
    switch (line.source.from) {
      case 'none':
        break;
      case 'detail':
        text = confirmedValue(input.details, line.source.key);
        break;
      case 'ack':
        text = input.ackRef;
        break;
      case 'helpline':
        text = input.helpline.number;
        break;
    }
    if (text !== undefined) out.push({ id: line.id, text });
  }
  return out;
}
