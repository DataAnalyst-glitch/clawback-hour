// hero-path R2.9: pack text in the person's language, or English with a flag when only English exists.
import { formatMessage, type Locale, type Pack } from '@clawback/packs';

export interface PreviewText {
  readonly text: string;
  readonly lang: Locale;
  readonly englishOnly: boolean;
}

function lookup(pack: Pack, locale: Locale, key: string): string | undefined {
  if (!Object.hasOwn(pack.messages, locale)) return undefined;
  const table = pack.messages[locale];
  if (table === undefined || !Object.hasOwn(table, key)) return undefined;
  return table[key];
}

export function previewText(
  pack: Pack,
  locale: Locale,
  key: string,
  params: Readonly<Record<string, string | number>> = {},
): PreviewText | null {
  const own = lookup(pack, locale, key);
  const template = own ?? lookup(pack, 'en', key);
  if (template === undefined) return null;
  const formatted = formatMessage(template, params);
  if (!formatted.ok) return null;
  if (own !== undefined) return { text: formatted.value, lang: locale, englishOnly: false };
  return { text: formatted.value, lang: 'en', englishOnly: locale !== 'en' };
}
