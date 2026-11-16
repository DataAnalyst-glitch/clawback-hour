// judge-board R2.1 to R2.3, R2.6 to R2.8 (task 2.2): the Lab. One button per made-up paste. The result is plain text
// in a polite live region. Nothing is stored, copied or sent; the state lives in this component only.
import { Button } from '@clawback/ui-kit';
import { useState } from 'react';
import type { Translate } from '../i18n/translate';
import { LAB_PRESETS, runPreset, type PresetRun } from './lab-presets';
import { previewText } from './preview-text';

const PREVIEW_POINTS = 80;

function LabText({
  t,
  label,
  text,
  endLabel,
}: {
  readonly t: Translate;
  readonly label: string;
  readonly text: string;
  readonly endLabel: string | null;
}) {
  const preview = previewText(text, PREVIEW_POINTS);
  const tail = Array.from(text).slice(-PREVIEW_POINTS).join('');
  return (
    <div className="judge-result">
      <p className="hint">{label}</p>
      <p className="judge-pasted">{preview.text}</p>
      {preview.truncated && (
        <>
          <p className="hint">{t('judge.lab.length', { length: preview.length })}</p>
          {endLabel !== null && (
            <>
              <p className="hint">{endLabel}</p>
              <p className="judge-pasted">{tail}</p>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function JudgeLab({ t }: { readonly t: Translate }) {
  const [run, setRun] = useState<PresetRun | null>(null);
  return (
    <section aria-labelledby="judge-lab-title" className="judge-section">
      <h2 id="judge-lab-title">{t('judge.lab.title')}</h2>
      <p>{t('judge.lab.intro')}</p>
      <p className="hint">{t('judge.lab.run')}</p>
      {LAB_PRESETS.map((preset) => (
        <Button
          key={preset.id}
          variant="secondary"
          onClick={() => {
            setRun(runPreset(preset));
          }}
        >
          {t(preset.labelKey)}
        </Button>
      ))}
      <div role="status" aria-live="polite">
        {run !== null && (
          <>
            <LabText t={t} label={t('judge.lab.input')} text={run.input} endLabel={null} />
            <LabText
              t={t}
              label={t('judge.lab.output')}
              text={run.output}
              endLabel={t('judge.lab.end')}
            />
            <p className="judge-verdict">
              {run.masked ? t('judge.lab.masked') : t('judge.lab.notMasked')}
            </p>
            <p>{t('judge.lab.count', { count: run.maskedCount })}</p>
          </>
        )}
      </div>
    </section>
  );
}
