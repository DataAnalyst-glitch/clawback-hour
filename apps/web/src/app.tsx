// The Web Shell (foundation R13.1): one main landmark and one h1 with the product name, then the golden-hour
// flow (spec golden-hour-ritual). The product name is a brand constant, not a translated string.
// Language is its own state, so switching it never resets the steps or the typed values (i18n.md rule 4).
import { useEffect, useMemo, useState } from 'react';
import { CATALOGS } from './i18n/catalogs';
import { APP_LOCALES, createTranslator, type AppLocale } from './i18n/translate';
import { buildContext } from './ritual/ritual-context';
import { RitualApp } from './ritual/ritual-app';

export const PRODUCT_NAME = 'Clawback Hour';

/** Language names are shown in their own language and are not translated. */
const LANGUAGE_NAMES: Readonly<Record<AppLocale, string>> = {
  en: 'English',
  te: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
};

export function App() {
  const [locale, setLocale] = useState<AppLocale>('en');
  const t = useMemo(() => createTranslator(CATALOGS, locale), [locale]);
  const context = useMemo(() => buildContext(), []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <main>
      <h1>{PRODUCT_NAME}</h1>
      <div className="lang" role="group" aria-label={t('ritual.lang.label')}>
        {APP_LOCALES.map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            className="button button-secondary"
            aria-pressed={code === locale}
            onClick={() => {
              setLocale(code);
            }}
          >
            {LANGUAGE_NAMES[code]}
          </button>
        ))}
      </div>
      {context.ok ? (
        <RitualApp t={t} locale={locale} context={context.value} />
      ) : (
        <p>{t('ritual.error.generic')}</p>
      )}
      <p className="hint footer-notice">{t('ritual.notice.footer')}</p>
    </main>
  );
}
