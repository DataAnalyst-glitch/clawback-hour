// golden-hour-ritual R1.2, R6.1 (task 3.2): one step per screen, with its title, one-line reason and one main button.
// Progress is plain text ("Step 2 of 7"): no countdown, no timer and no candle (owner decision D-1).
import type { StepDef } from '@clawback/core';
import { ArrowRightIcon } from '@clawback/ui-kit/icons/arrow-right-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import { ReadAloud } from '../read-aloud/read-aloud';
import { AckBody } from './ack-body';
import { ContactCard } from './contact-card';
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

export function StepScreen(props: ScreenProps & { readonly step: StepDef }) {
  const { t, locale, pack, view, send, step } = props;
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
      <button
        type="button"
        className="button button-primary"
        onClick={() => {
          send({ type: 'completeStep', stepId: step.id });
        }}
      >
        <ArrowRightIcon size={20} />
        {t('ritual.step.done')}
      </button>
    </section>
  );
}
