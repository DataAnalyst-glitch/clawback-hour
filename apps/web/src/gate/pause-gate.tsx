// hero-path R1.1, R1.2, R1.8, R2.1 (task 1.2): the Pause Gate. One question, two answers, the OTP notice and the
// country picker. Nothing is stored and nothing is sent from here.
import type { CountryCode } from '@clawback/packs';
import { Button } from '@clawback/ui-kit';
import type { CountryOption } from '../country/country-list';
import { CountryPicker } from '../country/country-picker';
import type { Translate } from '../i18n/translate';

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
      <h2 id="gate-title">{t('gate.question.title')}</h2>
      <p className="hint">{t('ritual.notice.otp')}</p>
      <Button variant="primary" onClick={onYes}>
        {t('gate.answer.yes')}
      </Button>
      <Button variant="secondary" onClick={onNo}>
        {t('gate.answer.no')}
      </Button>
      <CountryPicker t={t} value={country} options={options} onChange={onCountry} />
    </section>
  );
}
