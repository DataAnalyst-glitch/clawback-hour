// golden-hour-ritual R1.2, R6.1 (task 3.2): one step per screen, with its title, one-line reason and one main button.
// Progress is plain text ("Step 2 of 6"): no countdown, no timer and no candle (owner decision D-1).
import type { StepDef } from '@clawback/core';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { ArrowRightIcon } from '@clawback/ui-kit/icons/arrow-right-icon';
import { useState } from 'react';
import { ScreenHeading } from '../a11y/screen-heading';
import { ReadAloud } from '../read-aloud/read-aloud';
import { AckBody } from './ack-body';
import { ContactCard } from './contact-card';
import { DETAIL_KEYS, type DetailKey } from './details';
import { DetailsBody } from './details-body';
import { PortalBody } from './portal-body';
import { progressParams } from './progress-params';
import type { ScreenProps } from './screen-props';
import { stepContact, stepTitle } from './step-content';
import { screenKindOf } from './step-screens';
import { StepStepper } from './step-stepper';
import type { StepState } from './step-view';
import { TeleprompterBody } from './teleprompter-body';

function Body(props: ScreenProps & { readonly stepId: string }) {
  switch (screenKindOf(props.stepId)) {
    case 'details':
      return <DetailsBody {...props} />;
    case 'teleprompter':
      return <TeleprompterBody {...props} />;
    case 'acknowledgement':
      return <AckBody {...props} />;
    case 'portal':
      return <PortalBody {...props} />;
    case 'generic': {
      const contact = stepContact(props.pack, props.locale, props.stepId);
      return contact === null ? null : <ContactCard t={props.t} contact={contact} />;
    }
  }
}

/** The shown values that are not confirmed yet, as [key, value] pairs. */
function unconfirmedOf(view: ScreenProps['view']): readonly (readonly [DetailKey, string])[] {
  const out: (readonly [DetailKey, string])[] = [];
  for (const key of DETAIL_KEYS) {
    const field = view.details[key];
    if (field !== undefined && field.value !== '' && field.status !== 'confirmed') {
      out.push([key, field.value]);
    }
  }
  return out;
}

/** ui-calm-polish R9 (task 3.10): all optional, so a caller that does not wire them keeps the old screen. */
export interface StepNavProps {
  readonly reopened?: boolean;
  readonly onBack?: () => void;
  readonly onForward?: () => void;
  readonly onOpenCard?: () => void;
  readonly states?: readonly StepState[];
  readonly onOpenStep?: (index: number) => void;
}

/** ui-calm-polish R9.1: after Back, the line shows the step on screen (the 'current' stepper state), not the frontier. */
function shownProgress(
  progress: ScreenProps['view']['progress'],
  states: readonly StepState[] | undefined,
): { current: number; total: number } {
  const base = progressParams(progress);
  const at = states?.indexOf('current') ?? -1;
  return at >= 0 ? { current: at + 1, total: base.total } : base;
}

export function StepScreen(props: ScreenProps & StepNavProps & { readonly step: StepDef }) {
  const {
    t,
    locale,
    pack,
    view,
    send,
    step,
    reopened,
    onBack,
    onForward,
    onOpenCard,
    states,
    onOpenStep,
  } = props;
  const [held, setHeld] = useState(false);
  const isDetailsStep = screenKindOf(step.id) === 'details';
  const unconfirmed = isDetailsStep ? unconfirmedOf(view) : [];
  const holding = held && unconfirmed.length > 0;
  const headingId = `step-${step.id}-title`;
  const reasonKey = `ritual.step.${step.id}.why`;
  const specific = t(reasonKey);
  const reason = specific === reasonKey ? t('ritual.step.generic.why') : specific;
  return (
    <section aria-labelledby={headingId}>
      <p className="progress" data-testid="ritual-progress">
        {t('ritual.progress', shownProgress(view.progress, states))}
      </p>
      {states !== undefined && (
        <StepStepper
          t={t}
          states={states}
          onOpen={(index) => {
            onOpenStep?.(index);
          }}
        />
      )}
      <ScreenHeading id={headingId}>{stepTitle(pack, locale, step.id)}</ScreenHeading>
      {reopened === true && <p className="hint">{t('ritual.nav.reopened')}</p>}
      <ReadAloud t={t} screen={{ id: 'step', stepId: step.id }} pack={pack} />
      <p>{reason}</p>
      {!step.critical && <p className="hint">{t('ritual.step.optional')}</p>}
      <Body t={t} locale={locale} pack={pack} view={view} send={send} stepId={step.id} />
      {holding && (
        <div className="notice-box">
          <p role="status">
            {unconfirmed.length === 1
              ? t('ritual.confirm.pending.one')
              : t('ritual.confirm.pending.many', { count: unconfirmed.length })}
          </p>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              for (const [key, value] of unconfirmed) send({ type: 'confirmField', key, value });
            }}
          >
            {t('ritual.confirm.all')}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              setHeld(false);
              send({ type: 'completeStep', stepId: step.id });
            }}
          >
            {t('ritual.confirm.goOn')}
          </button>
        </div>
      )}
      <button
        type="button"
        className="button button-primary"
        onClick={() => {
          if (reopened === true) {
            onForward?.();
            return;
          }
          if (unconfirmed.length > 0) {
            setHeld(true);
            return;
          }
          send({ type: 'completeStep', stepId: step.id });
        }}
      >
        <ArrowRightIcon size={20} />
        {reopened === true ? t('ritual.nav.forward') : t('ritual.step.done')}
      </button>
      {!step.critical && reopened !== true && onOpenCard !== undefined && (
        <button type="button" className="button button-secondary" onClick={onOpenCard}>
          {t('ritual.nav.skip')}
        </button>
      )}
      {onBack !== undefined && (
        <button type="button" className="button button-secondary" onClick={onBack}>
          <ArrowLeftIcon size={20} />
          {t('ritual.nav.back')}
        </button>
      )}
    </section>
  );
}
