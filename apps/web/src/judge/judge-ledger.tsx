// judge-board R4.2 to R4.4 (task 4.2): the Ledger. One button runs the pack validator on the three bundled
// packs. Each row shows the country, "Valid" or "Not valid" with the rule codes, and for GB and US the
// data-only preview note. Codes only; no pack text is shown.
import { Button } from '@clawback/ui-kit';
import { useState } from 'react';
import type { Translate } from '../i18n/translate';
import { checkBundledPacks, type PackRow } from './pack-check';

function verdict(t: Translate, row: PackRow): string {
  if (row.ok) return t('judge.ledger.valid');
  const rules = row.rules.join(', ');
  return rules === '' ? t('judge.ledger.notValid') : `${t('judge.ledger.notValid')} (${rules})`;
}

export function JudgeLedger({ t }: { readonly t: Translate }) {
  const [rows, setRows] = useState<readonly PackRow[] | null>(null);
  return (
    <section aria-labelledby="judge-ledger-title" className="judge-section">
      <h2 id="judge-ledger-title">{t('judge.ledger.title')}</h2>
      <p>{t('judge.ledger.intro')}</p>
      <Button
        variant="secondary"
        onClick={() => {
          setRows(checkBundledPacks());
        }}
      >
        {t('judge.ledger.run')}
      </Button>
      <div role="status" aria-live="polite">
        {rows !== null && (
          <ul aria-label={t('judge.ledger.results')} className="judge-list">
            {rows.map((row) => (
              <li key={row.country}>
                {`${t(`picker.country.${row.country}`)}: ${verdict(t, row)}`}
                {row.country !== 'IN' && ` ${t('judge.ledger.preview')}`}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
