// inclusive-ui R4.2 to R4.6 (task 5.3): the "Cannot call? Report online" block with the Family message.
// The person taps Share or Copy; the app only hands the text to the device. It sends nothing and calls nobody.
import { HelpBlock } from '@clawback/ui-kit/help-block';
import { useEffect, useState } from 'react';
import { useAnnounce } from '../a11y/announcer';
import type { Translate } from '../i18n/translate';
import { contactAction } from '../ritual/contact-action';
import { familyMessage } from './family-message';
import type { ReportOnline } from './report-online';
import { browserShareHost, hasShareSheet, shareText } from './share-adapter';

export function FamilyHelp({
  t,
  helpline,
  report,
}: {
  readonly t: Translate;
  readonly helpline: string;
  readonly report: ReportOnline | null;
}) {
  const announce = useAnnounce();
  const [kind, setKind] = useState<'share' | 'copy'>('copy');
  const [failed, setFailed] = useState(false);

  // The share sheet is looked up in the browser only, so a server render shows Copy.
  useEffect(() => {
    setKind(hasShareSheet() ? 'share' : 'copy');
  }, []);

  const link = report === null ? null : contactAction({ type: 'url', value: report.url });
  const message = familyMessage(t, helpline, link?.kind === 'open' ? link.href : '');

  const run = async (): Promise<void> => {
    const result = await shareText(browserShareHost(), message);
    setFailed(result === 'failed' && kind === 'copy');
    if (result === 'copied') announce(t('help.family.copied'));
  };

  return (
    <HelpBlock
      title={t('help.noCall.title')}
      reportLabel={t('help.reportOnline')}
      report={
        report === null || link?.kind !== 'open'
          ? null
          : {
              url: link.href,
              sourceUrl: report.sourceUrl,
              sourceLabel: t('preview.source.link'),
              checked: t('preview.asOf', { date: report.asOf }),
            }
      }
      message={message}
      hint={t('help.family.hint')}
      actionKind={kind}
      actionLabel={kind === 'share' ? t('help.family.share') : t('help.family.copy')}
      onAction={() => {
        void run();
      }}
      {...(failed ? { failed: t('help.family.copyFailed') } : {})}
    />
  );
}
