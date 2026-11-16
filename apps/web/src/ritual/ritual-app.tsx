// golden-hour-ritual R1.1 to R1.3, R6.1, R6.2 (tasks 3.2, 3.3): the ritual flow. One calm screen at a time.
// The helpline button is on every screen. A failure shows a calm message with a next action, never a raw error.
// The finale is plain words: the Halloween theme stays off victim screens (safety rule 3, owner decision D-1).
import { useMemo } from 'react';
import type { AppLocale, Translate } from '../i18n/translate';
import { browserStorage } from './browser-storage';
import { errorMessageKey } from './error-text';
import { HelplineBar } from './helpline-bar';
import type { RitualContext } from './ritual-context';
import { ScreenBoundary } from './screen-boundary';
import { StartScreen } from './start-screen';
import { StepScreen } from './step-screen';
import { useSession } from './use-session';

export function RitualApp({
  t,
  locale,
  context,
}: {
  readonly t: Translate;
  readonly locale: AppLocale;
  readonly context: RitualContext;
}) {
  // The browser storage is reached only when it is used, so rendering never touches `window`.
  const storage = useMemo(
    () =>
      browserStorage({
        get localStorage() {
          return window.localStorage;
        },
      }),
    [],
  );
  const { session, view, storageIssue, restoreFailed, send, startNew } = useSession(
    context.init,
    storage,
  );

  return (
    <div lang={locale}>
      {restoreFailed && (
        <section className="notice-box" aria-labelledby="restore-title">
          <h2 id="restore-title">{t('ritual.restore.title')}</h2>
          <p>{t('ritual.restore.body')}</p>
          <button type="button" className="button button-secondary" onClick={startNew}>
            {t('ritual.restore.cta')}
          </button>
        </section>
      )}
      {session.error !== undefined && (
        <div className="notice-box" role="status">
          <p>{t(errorMessageKey(session.error.code))}</p>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              send({ type: 'dismissError' });
            }}
          >
            {t('ritual.error.dismiss')}
          </button>
        </div>
      )}
      {storageIssue && (
        <div className="notice-box" role="status">
          <p>{t('ritual.error.E-STORAGE')}</p>
        </div>
      )}
      <ScreenBoundary
        message={t('ritual.error.boundary')}
        continueLabel={t('ritual.error.continue')}
      >
        {!view.opened ? (
          <StartScreen
            t={t}
            onStart={() => {
              send({ type: 'open' });
            }}
          />
        ) : (
          <>
            {view.bound && (
              <section aria-labelledby="finale-title" className="finale">
                <h2 id="finale-title">{t('ritual.finale.title')}</h2>
                <p>{t('ritual.finale.body')}</p>
                {view.next !== null && <p>{t('ritual.finale.optional')}</p>}
              </section>
            )}
            {view.next !== null && (
              <StepScreen
                key={view.next.id}
                t={t}
                locale={locale}
                pack={context.pack}
                view={view}
                send={send}
                step={view.next}
              />
            )}
          </>
        )}
      </ScreenBoundary>
      <HelplineBar t={t} helpline={view.helpline} />
    </div>
  );
}
