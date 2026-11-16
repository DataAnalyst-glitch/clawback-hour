// judge-board R3.2 to R3.4 (task 3.2): the Seal. One button changes a copy of the fictional sample case; the
// copy fails the seal check and the original still passes. The state lives in this component only.
import { Button } from '@clawback/ui-kit';
import { useState } from 'react';
import type { Translate } from '../i18n/translate';
import { runSampleTamper, type SampleTamper } from './tamper-sample';

export function JudgeSeal({ t }: { readonly t: Translate }) {
  const [result, setResult] = useState<SampleTamper | null>(null);
  return (
    <section aria-labelledby="judge-seal-title" className="judge-section">
      <h2 id="judge-seal-title">{t('judge.seal.title')}</h2>
      <p>{t('judge.seal.intro')}</p>
      <Button
        variant="secondary"
        onClick={() => {
          setResult(runSampleTamper());
        }}
      >
        {t('judge.seal.run')}
      </Button>
      <div role="status" aria-live="polite">
        {result?.kind === 'done' && (
          <div className="judge-result">
            <p>{t('judge.seal.events', { events: result.events })}</p>
            <p>{result.copyPasses ? t('judge.seal.copyPasses') : t('judge.seal.copyFails')}</p>
            <p>
              {result.originalPasses
                ? t('judge.seal.originalPasses')
                : t('judge.seal.originalFails')}
            </p>
          </div>
        )}
        {result?.kind === 'invalid' && (
          <p className="judge-result">{t('judge.seal.invalid', { code: 'E-VALIDATION' })}</p>
        )}
      </div>
    </section>
  );
}
