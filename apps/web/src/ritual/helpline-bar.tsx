// golden-hour-ritual R1.3, R4.3 (task 3.2): the sticky one-tap helpline button, on every ritual screen.
// It comes from the bundled pack, so it renders with no network, AI or server (reliability non-negotiable 1).
import type { Helpline } from '@clawback/core';
import type { Translate } from '../i18n/translate';
import { contactAction } from './contact-action';

export function HelplineBar({
  t,
  helpline,
}: {
  readonly t: Translate;
  readonly helpline: Helpline;
}) {
  const action = contactAction({ type: 'phone', value: helpline.number });
  return (
    <div className="helpline" data-testid="helpline">
      <p className="helpline-name">{t('ritual.helpline.label', { name: helpline.label })}</p>
      {action.kind === 'dial' ? (
        <a className="button button-primary helpline-call" href={action.href}>
          {t('ritual.helpline.call', { number: helpline.number })}
        </a>
      ) : (
        <p className="helpline-call">{helpline.number}</p>
      )}
    </div>
  );
}
