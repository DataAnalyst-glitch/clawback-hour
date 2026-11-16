// hero-path R1.1, R1.2, R1.8, R2.1 (task 1.2): the Pause Gate. One question, two answers, the OTP notice and the
// country picker. Nothing is stored and nothing is sent from here.
import type { CountryCode } from '@clawback/packs';
import { Button } from '@clawback/ui-kit';
import { CheckIcon } from '@clawback/ui-kit/icons/check-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import type { CountryOption } from '../country/country-list';
import { CountryPicker } from '../country/country-picker';
import type { Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';

export function PauseGate({
  t,
  country,
  options,
  onCountry,
  onYes,
  onNo,
}: {
  readonly t: Translate;
  readonly country: CountryCode;
  readonly options: readonly CountryOption[];
  readonly onCountry: (code: CountryCode) => void;
  readonly onYes: () => void;
  readonly onNo: () => void;
}) {
  return (
    <section aria-labelledby="gate-title">
      <ScreenHeading id="gate-title">{t('gate.question.title')}</ScreenHeading>
      <ReadAloud t={t} screen={{ id: 'gate' }} />
      <p className="hint">{t('ritual.notice.otp')}</p>
      <CountryPicker t={t} value={country} options={options} onChange={onCountry} />
      <Button variant="primary" onClick={onYes} icon={<CheckIcon size={20} />}>
        {t('gate.answer.yes')}
      </Button>
      <Button variant="secondary" onClick={onNo}>
        {t('gate.answer.no')}
      </Button>
    </section>
  );
}
