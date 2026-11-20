// golden-hour-ritual R1.2, R6.1 (task 3.2): one step per screen, with its title, one-line reason and one main button.
// Progress is plain text ("Step 2 of 7"): no countdown, no timer and no candle (owner decision D-1).
import type { StepDef } from '@clawback/core';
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
import { TeleprompterBody } from './teleprompter-body';

function Body(props: ScreenProps & { readonly stepId: string }) {
  switch (screenKindOf(props.stepId)) {
    case 'details':
      return <DetailsBody {...props} mode="details" />;
    case 'confirm':
      return <DetailsBody {...props} mode="confirm" />;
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

export function StepScreen(props: ScreenProps & { readonly step: StepDef }) {
  const { t, locale, pack, view, send, step } = props;
  const [held, setHeld] = useState(false);
  const isConfirmStep = screenKindOf(step.id) === 'confirm';
  const unconfirmed = isConfirmStep ? unconfirmedOf(view) : [];
  const holding = held && unconfirmed.length > 0;
  const headingId = `step-${step.id}-title`;
  const reasonKey = `ritual.step.${step.id}.why`;
  const specific = t(reasonKey);
  const reason = specific === reasonKey ? t('ritual.step.generic.why') : specific;
  return (
    <section aria-labelledby={headingId}>
      <p className="progress" data-testid="ritual-progress">
        {t('ritual.progress', progressParams(view.progress))}
      </p>
      <ScreenHeading id={headingId}>{stepTitle(pack, locale, step.id)}</ScreenHeading>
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
          if (unconfirmed.length > 0) {
            setHeld(true);
            return;
          }
          send({ type: 'completeStep', stepId: step.id });
        }}
      >
        <ArrowRightIcon size={20} />
        {t('ritual.step.done')}
      </button>
    </section>
  );
}
