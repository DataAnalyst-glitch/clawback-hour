// golden-hour-ritual R4.1, R4.2: the call script, filled with confirmed values exactly as entered.
// Each template gets only the one placeholder it needs. An error names the catalog key, never a
// value.
import { coreError, err, ok, type CoreError, type Result } from '@clawback/core';
import { formatMessage } from '@clawback/packs';
import { confirmedValue, type DetailKey, type Details } from './details';
import { formatRupees } from './format-amount';

export interface TeleprompterLine {
  readonly id: string;
  readonly text: string;
}

const PREFIX = 'ritual.teleprompter.';

type Source =
  | { readonly from: 'none' }
  | { readonly from: 'detail'; readonly key: DetailKey }
  | { readonly from: 'payment' }
  | { readonly from: 'ack' };

const LINES: readonly {
  readonly id: string;
  readonly placeholder?: string;
  readonly source: Source;
}[] = [
  { id: 'intro', source: { from: 'none' } },
  { id: 'amount', placeholder: 'amount', source: { from: 'detail', key: 'amount' } },
  { id: 'when', placeholder: 'when', source: { from: 'detail', key: 'incidentTime' } },
  { id: 'reference', placeholder: 'reference', source: { from: 'detail', key: 'reference' } },
  { id: 'bank', placeholder: 'bank', source: { from: 'payment' } },
  { id: 'beneficiary', placeholder: 'beneficiary', source: { from: 'detail', key: 'beneficiary' } },
  { id: 'ack', placeholder: 'ack', source: { from: 'ack' } },
];

/**
 * smoke-fixes R2.3 (D144 b): how the payment method is said. The text is shown as entered, except that "upi" in any
 * case is shown as "UPI". An empty value gives no method.
 */
export function methodText(raw: string | undefined): string | undefined {
  const trimmed = (raw ?? '').trim();
  if (trimmed === '') return undefined;
  return trimmed.toLowerCase() === 'upi' ? 'UPI' : trimmed;
}

export function buildTeleprompter(input: {
  catalog: Readonly<Record<string, string>>;
  details: Details;
  ackRef?: string;
  /**
   * When given, a plain-number amount is said as rupees (smoke-fixes R2.1). Without it the amount is said as entered.
   */
  locale?: string;
}): Result<readonly TeleprompterLine[], CoreError> {
  const out: TeleprompterLine[] = [];
  for (const line of LINES) {
    let value: string | undefined;
    let templateId: string = line.id;
    const params: Record<string, string> = {};
    switch (line.source.from) {
      case 'none':
        value = '';
        break;
      case 'detail':
        value = confirmedValue(input.details, line.source.key);
        if (line.id === 'amount' && value !== undefined && input.locale !== undefined) {
          value = formatRupees(value, input.locale) ?? value;
        }
        break;
      case 'payment': {
        // smoke-fixes R2.3, R2.4: method and bank in one line, or just one of them, or no line.
        const method = methodText(confirmedValue(input.details, 'paymentMode'));
        const bank = confirmedValue(input.details, 'bankOrApp');
        if (method !== undefined && bank !== undefined) {
          templateId = 'methodBank';
          params['method'] = method;
          params['bank'] = bank;
          value = bank;
        } else if (method !== undefined) {
          templateId = 'method';
          params['method'] = method;
          value = method;
        } else {
          value = bank;
        }
        break;
      }
      case 'ack':
        value = input.ackRef;
        break;
    }
    if (value === undefined) continue;

    const catalogKey = PREFIX + templateId;
    const template = Object.hasOwn(input.catalog, catalogKey)
      ? input.catalog[catalogKey]
      : undefined;
    if (template === undefined) return err(coreError('E-CONFIG-INVALID', { path: catalogKey }));

    if (line.placeholder !== undefined && !('method' in params)) params[line.placeholder] = value;
    const text = formatMessage(template, params);
    if (!text.ok) return err(coreError('E-CONFIG-INVALID', { path: catalogKey }));
    out.push({ id: line.id, text: text.value });
  }
  return ok(out);
}

/**
 * Fallback when buildTeleprompter fails with E-CONFIG-INVALID (review finding 15): one line per
 * confirmed value (the helpline line was removed, ui-calm-polish R5). The text is the raw value,
 * with no template and no intro. Ids and order match buildTeleprompter.
 */
export function plainTeleprompterLines(input: {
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
      case 'payment':
        // The fallback keeps its old rule: the bank or app as entered (smoke-fixes R2.5).
        text = confirmedValue(input.details, 'bankOrApp');
        break;
      case 'ack':
        text = input.ackRef;
        break;
    }
    if (text !== undefined) out.push({ id: line.id, text });
  }
  return out;
}
