// judge-board R5.1 (task 5.2): the Drill. Two links open the app in a failure mode; one note explains how to test
// offline. Plain links to the same site, no script.
import type { Translate } from '../i18n/translate';

export function JudgeDrill({ t }: { readonly t: Translate }) {
  return (
    <section aria-labelledby="judge-drill-title" className="judge-section">
      <h2 id="judge-drill-title">{t('judge.drill.title')}</h2>
      <p>{t('judge.drill.intro')}</p>
      <p>
        <a className="button button-secondary" href="/?drill=ai-down">
          {t('judge.drill.aiDown')}
        </a>
      </p>
      <p>
        <a className="button button-secondary" href="/?drill=slow">
          {t('judge.drill.slow')}
        </a>
      </p>
      <p>{t('judge.drill.offline')}</p>
    </section>
  );
}
