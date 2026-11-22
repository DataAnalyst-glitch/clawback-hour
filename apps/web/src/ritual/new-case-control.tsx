// ui-calm-polish R3.1 to R3.4 (task 3.3): "Start a new case". Closed, it is one secondary button. Open, it is an
// in-page panel (not window.confirm) with a focused heading, the plain sentence, a confirm and a cancel button.
// Opening and cancelling never touch storage; only `onConfirm` does, in the caller. Cancel returns focus to the
// opening button.
import { useEffect, useRef, useState } from 'react';
import type { Translate } from '../i18n/translate';

export function NewCaseControl({
  t,
  onConfirm,
}: {
  readonly t: Translate;
  readonly onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      heading.current?.focus();
    } else if (wasOpen.current) {
      opener.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  if (!open) {
    return (
      <button
        ref={opener}
        type="button"
        className="button button-secondary"
        onClick={() => {
          setOpen(true);
        }}
      >
        {t('ritual.newCase.cta')}
      </button>
    );
  }

  return (
    <section className="notice-box" aria-labelledby="new-case-title">
      <h2 id="new-case-title" ref={heading} tabIndex={-1}>
        {t('ritual.newCase.title')}
      </h2>
      <p>{t('ritual.newCase.body')}</p>
      <button type="button" className="button button-secondary" onClick={onConfirm}>
        {t('ritual.newCase.confirm')}
      </button>
      <button
        type="button"
        className="button button-secondary"
        onClick={() => {
          setOpen(false);
        }}
      >
        {t('ritual.newCase.cancel')}
      </button>
    </section>
  );
}
