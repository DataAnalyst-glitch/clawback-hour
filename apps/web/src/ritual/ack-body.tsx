// golden-hour-ritual R6.4 (task 3.2): save the acknowledgement number from the call, exactly as entered.
// A number that looks like a card number is refused with a calm hint by the session (E-VALIDATION).
import { useState } from 'react';
import type { ScreenProps } from './screen-props';

export function AckBody({ t, view, send }: ScreenProps) {
  const [value, setValue] = useState('');
  return (
    <div className="field">
      <label htmlFor="ack">{t('ritual.ack.label')}</label>
      <p className="hint" id="ack-hint">
        {t('ritual.ack.hint')}
      </p>
      <input
        id="ack"
        type="text"
        autoComplete="off"
        inputMode="text"
        aria-describedby="ack-hint"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
        }}
      />
      <button
        type="button"
        className="button button-secondary"
        disabled={value === ''}
        onClick={() => {
          send({ type: 'enterAck', value });
        }}
      >
        {t('ritual.ack.save')}
      </button>
      {view.ackRef !== undefined && (
        <p className="confirmed" role="status">
          {t('ritual.ack.saved', { value: view.ackRef })}
        </p>
      )}
    </div>
  );
}
