// golden-hour-ritual R2.1 to R2.4, R3.2, R3.3 (task 3.2): tell what happened, then check each detail.
// Mode 'details': a free-text box and "Fill the fields from my message". The helper is optional: if it is down,
// slow or refuses, the person sees a calm message and the fields below stay open for manual entry (R2.3).
// Mode 'confirm': each value has a "This is correct" button; a reference that fails its format cannot be confirmed.
// The typed message is held in this screen only and is cleared after reading. It is never stored (safety rule 1).
import { useState } from 'react';
import { DETAIL_KEYS, type DetailKey } from './details';
import { errorMessageKey } from './error-text';
import { runExtraction, type ManualCode } from './extraction-port';
import { portFor } from './ai-ports';
import { browserScheduler } from './scheduler';
import type { ScreenProps } from './screen-props';

export function DetailsBody(props: ScreenProps & { readonly mode: 'details' | 'confirm' }) {
  const { t, locale, view, send, mode } = props;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState<ManualCode | null>(null);

  const extract = async (): Promise<void> => {
    setBusy(true);
    setManual(null);
    const outcome = await runExtraction(portFor(window.location.search), text, locale, {
      scheduler: browserScheduler,
    });
    setBusy(false);
    if (outcome.kind === 'proposed') {
      setText('');
      send({ type: 'proposeFields', fields: outcome.fields });
    } else {
      setManual(outcome.code);
    }
  };

  const shown: readonly DetailKey[] =
    mode === 'details'
      ? DETAIL_KEYS
      : DETAIL_KEYS.filter((key) => (view.details[key]?.value ?? '') !== '');

  return (
    <div>
      {mode === 'details' && (
        <div className="field">
          <label htmlFor="describe">{t('ritual.details.describe.label')}</label>
          <p className="hint" id="describe-hint">
            {t('ritual.details.describe.hint')}
          </p>
          <textarea
            id="describe"
            rows={4}
            value={text}
            aria-describedby="describe-hint"
            onChange={(event) => {
              setText(event.target.value);
            }}
          />
          <button
            type="button"
            className="button button-secondary"
            disabled={busy || text.trim() === ''}
            onClick={() => {
              void extract();
            }}
          >
            {t('ritual.details.extract')}
          </button>
          {busy && <p role="status">{t('ritual.details.extracting')}</p>}
          {manual !== null && <p role="status">{t(errorMessageKey(manual))}</p>}
        </div>
      )}
      {mode === 'confirm' && shown.length === 0 && <p>{t('ritual.confirm.empty')}</p>}
      {shown.map((key) => {
        const field = view.details[key];
        const label = t(`ritual.details.field.${key}`);
        return (
          <div className="field" key={key}>
            <label htmlFor={`field-${key}`}>{label}</label>
            <input
              id={`field-${key}`}
              type="text"
              autoComplete="off"
              value={field?.value ?? ''}
              onChange={(event) => {
                send({ type: 'editField', key, value: event.target.value });
              }}
            />
            {field?.status === 'proposed' && <p className="hint">{t('ritual.details.proposed')}</p>}
            {field?.unverified === true && <p className="hint">{t('ritual.details.unverified')}</p>}
            {mode === 'confirm' && field !== undefined && field.status !== 'confirmed' && (
              <button
                type="button"
                className="button button-secondary"
                aria-label={`${t('ritual.details.confirm')}: ${label}`}
                onClick={() => {
                  send({ type: 'confirmField', key, value: field.value });
                }}
              >
                {t('ritual.details.confirm')}
              </button>
            )}
            {mode === 'confirm' && field?.status === 'confirmed' && (
              <p className="confirmed">{t('ritual.details.confirmed')}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
