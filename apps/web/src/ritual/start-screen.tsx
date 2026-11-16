// golden-hour-ritual R1.1 (task 3.2): the start screen. One button; the required OTP notice is shown here.
// No timer and no countdown (owner decision D-1, 16 Nov 2026).
import type { Translate } from '../i18n/translate';

export function StartScreen({
  t,
  onStart,
}: {
  readonly t: Translate;
  readonly onStart: () => void;
}) {
  return (
    <section aria-labelledby="start-title">
      <h2 id="start-title">{t('ritual.start.title')}</h2>
      <p>{t('ritual.start.body')}</p>
      <p className="hint">{t('ritual.notice.otp')}</p>
      <button type="button" className="button button-primary" onClick={onStart}>
        {t('ritual.start.cta')}
      </button>
    </section>
  );
}
