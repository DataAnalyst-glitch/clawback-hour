// golden-hour-ritual R1.4, R6.2 (task 3.1): the translator. Pure; the catalogs are passed in.
// A key missing in the chosen language falls back to English. A key missing in both returns the key itself,
// so a screen never shows an error text and never throws. Values are put in as they are (formatMessage scans the
// template once, so a brace or `$&` inside a value is never expanded). Numbers, references and helplines are
// never translated: they are passed as params (i18n.md rule 3).
import { formatMessage } from '@clawback/packs';

export const APP_LOCALES = ['en', 'te'] as const;
export type AppLocale = (typeof APP_LOCALES)[number];

export type Catalog = Readonly<Record<string, string>>;
export type Catalogs = Readonly<Record<AppLocale, Catalog>>;
export type Params = Readonly<Record<string, string | number>>;
export type Translate = (key: string, params?: Params) => string;

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (APP_LOCALES as readonly string[]).includes(value);
}

function lookup(catalog: Catalog, key: string): string | undefined {
  return Object.hasOwn(catalog, key) ? catalog[key] : undefined;
}

export function createTranslator(catalogs: Catalogs, locale: AppLocale): Translate {
  const order: readonly AppLocale[] = locale === 'en' ? ['en'] : [locale, 'en'];
  return (key, params = {}) => {
    for (const code of order) {
      const template = lookup(catalogs[code], key);
      if (template === undefined) continue;
      const text = formatMessage(template, params);
      if (text.ok) return text.value;
    }
    return key;
  };
}
