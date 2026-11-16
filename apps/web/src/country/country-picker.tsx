// hero-path R2.1, R2.2 (task 3.1): the country picker. Three buttons; the pressed one is the chosen country.
import type { CountryCode } from '@clawback/packs';
import { Button } from '@clawback/ui-kit';
import type { Translate } from '../i18n/translate';
import type { CountryOption } from './country-list';

export function CountryPicker({
  t,
  value,
  options,
  onChange,
}: {
  readonly t: Translate;
  readonly value: CountryCode;
  readonly options: readonly CountryOption[];
  readonly onChange: (code: CountryCode) => void;
}) {
  return (
    <div className="picker" role="group" aria-labelledby="picker-label">
      <p id="picker-label" className="hint">
        {t('picker.label')}
      </p>
      {options.map((option) => (
        <Button
          key={option.code}
          variant="secondary"
          pressed={option.code === value}
          onClick={() => {
            onChange(option.code);
          }}
        >
          {t(`picker.country.${option.code}`)}
          <span className="picker-note">
            {option.full ? t('picker.full.label') : t('picker.preview.label')}
          </span>
        </Button>
      ))}
    </div>
  );
}
