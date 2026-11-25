// judge-board R3.2 to R3.4 (task 3.2): the Seal. One button changes a copy of the fictional sample case; the
// copy fails the seal check and the original still passes. The state lives in this component only.
// seal-crack R1.2, R1.3, R6.2 (task 5): after a tamper run whose copy fails, the broken mark shows. The sound
// flag and checkId are in memory only; nothing is written to storage.
import { Button } from '@clawback/ui-kit';
import { useState } from 'react';
import { SealMark } from '../case/seal-mark';
import type { Translate } from '../i18n/translate';
import { runSampleTamper, type SampleTamper } from './tamper-sample';

export function JudgeSeal({
  t,
  run = runSampleTamper,
}: {
  readonly t: Translate;
  /** The tamper run. Defaults to the bundled fictional sample; a test passes its own. */
  readonly run?: () => SampleTamper;
}) {
  const [result, setResult] = useState<SampleTamper | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [checkId, setCheckId] = useState(0);
  const broken = result?.kind === 'done' && !result.copyPasses;
  return (
    <section aria-labelledby="judge-seal-title" className="judge-section">
      <h2 id="judge-seal-title">{t('judge.seal.title')}</h2>
      <p>{t('judge.seal.intro')}</p>
      <Button
        variant="secondary"
        onClick={() => {
          setCheckId((n) => n + 1);
          setResult(run());
        }}
      >
        {t('judge.seal.run')}
      </Button>
      <SealMark t={t} broken={broken} checkId={checkId} soundOn={soundOn} onSound={setSoundOn} />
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
