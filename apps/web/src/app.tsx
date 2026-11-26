// The Web Shell (foundation R13.1): one main landmark and one h1 with the product name, then the golden-hour
// flow (spec golden-hour-ritual). The product name is a brand constant, not a translated string.
// Language is its own state, so switching it never resets the steps or the typed values (i18n.md rule 4).
// inclusive-ui R1.1, R1.3, R3.6: the text size control sits above the screen, language and text size are saved
// together, and one polite live region lives here.
import { TextSizeControl } from '@clawback/ui-kit/text-size-control';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { AnnouncerProvider } from './a11y/announcer';
import { CATALOGS } from './i18n/catalogs';
import { APP_LOCALES, createTranslator, type AppLocale } from './i18n/translate';
import { InstallButton } from './install-button';
import { useScreenId } from './screen-context';
import { UpdateBanner } from './update-banner';
import { useInstallPrompt } from './use-install-prompt';
import { usePreferences } from './preferences/use-preferences';
import { HelplineBar } from './ritual/helpline-bar';
import { buildContext, FALLBACK_HELPLINE } from './ritual/ritual-context';
import { sessionView, startSession } from './ritual/session';
import { useInputFocusFlag } from './ritual/use-input-focus';
import { HeroApp } from './hero-app';
import { isJudgePath } from './judge/judge-route';
import { themeFor } from './theme';

export const PRODUCT_NAME = 'Clawback Hour';

/** ui-final-polish R8.5: the install button shows only on these screens, never on the Gate or a ritual step. */
const INSTALL_SCREENS: ReadonlySet<string> = new Set([
  'check',
  'preview',
  'card',
  'packet',
  'seal',
  'finale',
]);

// judge-board R1.1: the board is a separate chunk, loaded only on /judge, so victims never download it
// (tech.md mobile budgets). Only the tiny route check above is in the first bundle.
const JudgeBoard = lazy(() =>
  import('./judge/judge-board').then((module) => ({ default: module.JudgeBoard })),
);

/** Language names are shown in their own language and are not translated. */
const LANGUAGE_NAMES: Readonly<Record<AppLocale, string>> = {
  en: 'English',
  te: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
};

/**
 * seal-crack R7.1, R7.2: text size and language controls show on the start screen (the Gate) only, never on /judge.
 * An empty screen id means HeroApp has not reported yet (first paint); the controls show then too, so the page does
 * not shift when the id arrives (Lighthouse CLS 0.142).
 */
export function showDisplayControls(screenId: string, pathname: string): boolean {
  return (screenId === 'gate' || screenId === '') && !isJudgePath(pathname);
}

/** judge-board R1.1: the page path, read once per render of the shell; "/" when there is no window. */
function currentPath(): string {
  return typeof window === 'undefined' ? '/' : window.location.pathname;
}

export interface AppProps {
  /** The page path. When it is left out, the shell reads `window.location.pathname`. */
  readonly pathname?: string;
}

export function App({ pathname = currentPath() }: AppProps) {
  const { locale, textSize, setLocale, setTextSize } = usePreferences();
  const t = useMemo(() => createTranslator(CATALOGS, locale), [locale]);
  const context = useMemo(() => buildContext(), []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useInputFocusFlag();
  const screenId = useScreenId();
  const { canInstall, standalone, install } = useInstallPrompt();

  // ui-calm-polish R1.4: the night theme only on /judge; set before paint and removed when leaving.
  const theme = themeFor(pathname);
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') root.setAttribute('data-theme', 'night');
    else root.removeAttribute('data-theme');
    return () => {
      root.removeAttribute('data-theme');
    };
  }, [theme]);

  return (
    <main>
      <AnnouncerProvider>
        <h1>{PRODUCT_NAME}</h1>
        {showDisplayControls(screenId, pathname) && (
          <>
            <TextSizeControl
              groupLabel={t('text.size.label')}
              names={{
                normal: t('text.size.normal'),
                large: t('text.size.large'),
                largest: t('text.size.largest'),
              }}
              value={textSize}
              onChange={setTextSize}
            />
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
          </>
        )}
        {isJudgePath(pathname) ? (
          <>
            <Suspense fallback={<p role="status">{t('judge.loading')}</p>}>
              <JudgeBoard t={t} />
            </Suspense>
            {/* ui-calm-polish R9.8: the helpline is on /judge too, from the bundled pack (works offline). */}
            {context.ok && (
              <HelplineBar
                t={t}
                helpline={sessionView(startSession(context.value.init)).helpline}
                pack={context.value.pack}
              />
            )}
          </>
        ) : context.ok ? (
          <HeroApp t={t} locale={locale} context={context.value} />
        ) : (
          <>
            <p>{t('ritual.error.generic')}</p>
            <p>
              <a className="button button-primary" href={`tel:${FALLBACK_HELPLINE}`}>
                {t('ritual.helpline.call', { number: FALLBACK_HELPLINE })}
              </a>
            </p>
          </>
        )}
        <UpdateBanner t={t} />
        <footer>
          <p className="hint footer-notice">{t('ritual.notice.footer')}</p>
          <InstallButton
            t={t}
            canInstall={canInstall && INSTALL_SCREENS.has(screenId)}
            standalone={standalone}
            onInstall={install}
          />
          <p>
            <a className="footer-link" href="/judge">
              {t('footer.judges')}
            </a>
          </p>
        </footer>
      </AnnouncerProvider>
    </main>
  );
}
