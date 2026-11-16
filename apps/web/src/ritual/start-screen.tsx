// golden-hour-ritual R1.1 (task 3.2): the start screen. One button; the required OTP notice is shown here.
// No timer and no countdown (owner decision D-1, 16 Nov 2026).
import { Button } from '@clawback/ui-kit';
import { ArrowRightIcon } from '@clawback/ui-kit/icons/arrow-right-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import type { Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';

export function StartScreen({
  t,
  onStart,
}: {
  readonly t: Translate;
  readonly onStart: () => void;
}) {
  return (
    <section aria-labelledby="start-title">
      <ScreenHeading id="start-title">{t('ritual.start.title')}</ScreenHeading>
      <ReadAloud t={t} screen={{ id: 'ritual-start' }} />
      <p>{t('ritual.start.body')}</p>
      <p className="hint">{t('ritual.notice.otp')}</p>
      <Button variant="primary" onClick={onStart} icon={<ArrowRightIcon size={20} />}>
        {t('ritual.start.cta')}
      </Button>
    </section>
  );
}
