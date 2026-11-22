// golden-hour-ritual R1.1 to R1.3, R6.1, R6.2 (tasks 3.2, 3.3): the ritual flow. One calm screen at a time.
// The helpline button is on every screen. A failure shows a calm message with a next action, never a raw error.
// The finale is plain words: the Halloween theme stays off victim screens (safety rule 3, owner decision D-1).
// hero-path task 3.2: the session is held by HeroApp and passed in, and `preOpen` draws what shows before the
// case is opened (the Gate, the Check or the start screen).
import type { StepDef } from '@clawback/core';
import { Button, Notice } from '@clawback/ui-kit';
import { ArrowRightIcon } from '@clawback/ui-kit/icons/arrow-right-icon';
import type { ReactNode } from 'react';
import type { AppLocale, Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';
import { errorMessageKey } from './error-text';
import { HelplineBar } from './helpline-bar';
import { NewCaseControl } from './new-case-control';
import type { RitualContext } from './ritual-context';
import { ScreenBoundary } from './screen-boundary';
import type { Command } from './session';
import type { StepNavProps, StepScreen } from './step-screen';
import type { RitualController } from './use-session';
import { ScreenLoading } from '../lazy-screens';

export function RitualApp({
  t,
  locale,
  context,
  controller,
  preOpen,
  onOpenCard,
  onStartNew,
  StepView,
  stepPending,
  stepNav,
  onBackToSteps,
  shownStep,
}: {
  readonly t: Translate;
  readonly locale: AppLocale;
  readonly context: RitualContext;
  readonly controller: RitualController;
  readonly preOpen: (send: (command: Command) => void) => ReactNode;
  readonly onOpenCard?: () => void;
  /** ui-calm-polish R3.1: when given, the bound finale offers "Start a new case". */
  readonly onStartNew?: () => void;
  /**
   * F-046 (tech.md mobile budgets): the step screen comes from the after-gate chunk, so it is not in the
   * entry chunk. Until it is there, `stepPending` is drawn (default: the loading view with the 1930 link).
   */
  readonly StepView?: typeof StepScreen;
  readonly stepPending?: ReactNode;
  /** ui-calm-polish R9 (task 3.10): Back, Continue, Skip and stepper props, passed through to the step view. */
  readonly stepNav?: StepNavProps;
  /** ui-calm-polish R9.5: when given, the finale shows "Back to your steps" once every step is done. */
  readonly onBackToSteps?: () => void;
  /** ui-calm-polish R9.1: the step on show (a reopened step). When missing, `view.next` is drawn. */
  readonly shownStep?: StepDef;
}) {
  const { session, view, storageIssue, restoreFailed, send, startNew } = controller;
  const onScreenStep = shownStep ?? view.next;

  return (
    <div lang={locale}>
      {restoreFailed && (
        <Notice>
          <h2 id="restore-title">{t('ritual.restore.title')}</h2>
          <p>{t('ritual.restore.body')}</p>
          <button type="button" className="button button-secondary" onClick={startNew}>
            {t('ritual.restore.cta')}
          </button>
        </Notice>
      )}
      {session.error !== undefined && (
        <Notice>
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
        </Notice>
      )}
      {storageIssue && (
        <Notice>
          <p>{t('ritual.error.E-STORAGE')}</p>
        </Notice>
      )}
      <ScreenBoundary
        message={t('ritual.error.boundary')}
        continueLabel={t('ritual.error.continue')}
      >
        {!view.opened ? (
          preOpen(send)
        ) : (
          <>
            {view.bound && shownStep === undefined && (
              <section aria-labelledby="finale-title" className="finale">
                <h2 id="finale-title">{t('ritual.finale.title')}</h2>
                <p>{t('ritual.finale.body')}</p>
                {view.next !== null && <p>{t('ritual.finale.optional')}</p>}
                {view.next === null && <ReadAloud t={t} screen={{ id: 'finale' }} />}
                {onOpenCard !== undefined && (
                  <Button
                    variant={view.next === null ? 'primary' : 'secondary'}
                    onClick={onOpenCard}
                    icon={<ArrowRightIcon size={20} />}
                  >
                    {t('card.open.cta')}
                  </Button>
                )}
                {view.next === null && onBackToSteps !== undefined && (
                  <Button variant="secondary" onClick={onBackToSteps}>
                    {t('ritual.nav.backToSteps')}
                  </Button>
                )}
                {onStartNew !== undefined && <NewCaseControl t={t} onConfirm={onStartNew} />}
              </section>
            )}
            {onScreenStep !== null &&
              (StepView === undefined ? (
                (stepPending ?? <ScreenLoading t={t} />)
              ) : (
                <StepView
                  key={onScreenStep.id}
                  t={t}
                  locale={locale}
                  pack={context.pack}
                  view={view}
                  send={send}
                  step={onScreenStep}
                  {...stepNav}
                />
              ))}
          </>
        )}
      </ScreenBoundary>
      <HelplineBar t={t} helpline={view.helpline} pack={context.pack} />
    </div>
  );
}
