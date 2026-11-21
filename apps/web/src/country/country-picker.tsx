// ui-final-polish R2.1 to R2.3 (task 3.5): the country chooser as radio cards. Native radios give one choice
// and arrow-key movement. Only the selected card shows the check icon.
import type { CountryCode } from '@clawback/packs';
import { CheckIcon } from '@clawback/ui-kit/icons/check-icon';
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
    <div className="picker" role="radiogroup" aria-labelledby="picker-label">
      <p id="picker-label" className="picker-label">
        {t('picker.label')}
      </p>
      {options.map((option) => (
        <label key={option.code} className="picker-card">
          <input
            type="radio"
            className="picker-input"
            name="country"
            value={option.code}
            checked={option.code === value}
            onChange={() => {
              onChange(option.code);
            }}
          />
          <span className="picker-text">
            {t(`picker.country.${option.code}`)}
            <span className="picker-note">
              {option.full ? t('picker.full.label') : t('picker.preview.label')}
            </span>
          </span>
          {option.code === value && <CheckIcon size={24} />}
        </label>
      ))}
    </div>
  );
}
