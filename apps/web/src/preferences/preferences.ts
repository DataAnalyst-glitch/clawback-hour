// inclusive-ui R1.3, P5 (task 2.1): the saved language and text size. Pure and total: any bad input gives the
// defaults and nothing here throws or reads the browser. It holds no case data.
import { isAppLocale, type AppLocale } from '../i18n/translate';

export const TEXT_SIZES = ['normal', 'large', 'largest'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export interface Preferences {
  readonly locale: AppLocale;
  readonly textSize: TextSize;
}

export const DEFAULT_PREFERENCES: Preferences = { locale: 'en', textSize: 'normal' };

function isTextSize(value: unknown): value is TextSize {
  return typeof value === 'string' && (TEXT_SIZES as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function own(bag: Readonly<Record<string, unknown>>, key: string): unknown {
  return Object.hasOwn(bag, key) ? bag[key] : undefined;
}

export function parsePreferences(raw: string | null): Preferences {
  if (raw === null) return DEFAULT_PREFERENCES;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // E-STORAGE: unreadable saved text. The defaults are used and nothing is shown or logged.
    return DEFAULT_PREFERENCES;
  }
  if (!isRecord(parsed)) return DEFAULT_PREFERENCES;
  const locale = own(parsed, 'locale');
  const textSize = own(parsed, 'textSize');
  return {
    locale: isAppLocale(locale) ? locale : DEFAULT_PREFERENCES.locale,
    textSize: isTextSize(textSize) ? textSize : DEFAULT_PREFERENCES.textSize,
  };
}

export function serialisePreferences(preferences: Preferences): string {
  return JSON.stringify({ locale: preferences.locale, textSize: preferences.textSize });
}
