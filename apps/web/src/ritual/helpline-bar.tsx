// golden-hour-ritual R1.3, R4.3 (task 3.2): the sticky one-tap helpline button, on every ritual screen.
// It comes from the bundled pack, so it renders with no network, AI or server (reliability non-negotiable 1).
// inclusive-ui R4.1, R4.7 (task 5.3): beside the call there is always "Report online" when the pack has a verified
// portal, and the Family message is one tap away in a details block. Nothing here sends or calls by itself.
import type { Helpline } from '@clawback/core';
import type { Pack } from '@clawback/packs';
import { GlobeIcon } from '@clawback/ui-kit/icons/globe-icon';
import { PhoneIcon } from '@clawback/ui-kit/icons/phone-icon';
import { useRef } from 'react';
import { FamilyHelp } from '../help/family-help';
import { reportOnline } from '../help/report-online';
import type { Translate } from '../i18n/translate';
import { contactAction } from './contact-action';
import { useBarHeight } from './use-bar-height';

export function HelplineBar({
  t,
  helpline,
  pack,
}: {
  readonly t: Translate;
  readonly helpline: Helpline;
  readonly pack: Pack;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  useBarHeight(barRef);
  const action = contactAction({ type: 'phone', value: helpline.number });
  const report = reportOnline(pack);
  const portal = report === null ? null : contactAction({ type: 'url', value: report.url });
  return (
    <>
      <div className="helpline" data-testid="helpline" ref={barRef}>
        <p className="helpline-name">{t('ritual.helpline.label', { name: helpline.label })}</p>
        <div className="helpline-links">
          {action.kind === 'dial' ? (
            <a className="button button-primary helpline-call" href={action.href}>
              <PhoneIcon size={20} />
              {t('ritual.helpline.call', { number: helpline.number })}
            </a>
          ) : (
            <p className="helpline-call">{helpline.number}</p>
          )}
          {portal?.kind === 'open' && (
            <a className="button button-secondary" href={portal.href}>
              <GlobeIcon size={20} />
              {t('help.reportOnline')}
            </a>
          )}
        </div>
      </div>
      <details className="help-details">
        <summary>{t('help.noCall.title')}</summary>
        <FamilyHelp t={t} helpline={helpline.number} report={report} />
      </details>
    </>
  );
}
