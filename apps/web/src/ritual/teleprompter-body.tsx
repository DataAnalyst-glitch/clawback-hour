// golden-hour-ritual R4.1, R4.2 (task 3.2): what to say on the call, filled with the confirmed details as entered.
// If the script cannot be built (E-CONFIG-INVALID), the plain lines are shown instead and the helpline stays.
import { CATALOGS } from '../i18n/catalogs';
import { buildTeleprompter, plainTeleprompterLines } from './teleprompter';
import type { ScreenProps } from './screen-props';

export function TeleprompterBody({ t, locale, view }: ScreenProps) {
  const ackInput = view.ackRef === undefined ? {} : { ackRef: view.ackRef };
  const built = buildTeleprompter({
    catalog: CATALOGS[locale],
    helpline: view.helpline,
    details: view.details,
    ...ackInput,
  });
  const lines = built.ok
    ? built.value
    : plainTeleprompterLines({ helpline: view.helpline, details: view.details, ...ackInput });
  return (
    <div>
      <h3>{t('ritual.teleprompter.title')}</h3>
      <ol className="teleprompter" data-testid="teleprompter">
        {lines.map((line) => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
}
