// hero-path R1.3, R1.5, R1.6, R1.9 (task 1.2): the five-tick Check and its result. Ticks are held by the parent,
// so they stay while the language changes. The text never uses the word "safe".
import { Button } from '@clawback/ui-kit';
import type { Translate } from '../i18n/translate';
import { PAUSE_RULES, type PauseRuleId, type PauseVerdict } from './pause-check';

export function PauseCheck({
  t,
  ticked,
  onToggle,
  result,
  onCheck,
  onBack,
}: {
  readonly t: Translate;
  readonly ticked: readonly string[];
  readonly onToggle: (id: PauseRuleId) => void;
  readonly result: PauseVerdict | null;
  readonly onCheck: () => void;
  readonly onBack: () => void;
}) {
  return (
    <section aria-labelledby="check-title">
      <h2 id="check-title">{t('gate.check.title')}</h2>
      <p className="hint">{t('gate.check.intro')}</p>
      {PAUSE_RULES.map((id) => (
        <label key={id} className="check-row">
          <input
            type="checkbox"
            checked={ticked.includes(id)}
            onChange={() => {
              onToggle(id);
            }}
          />
          <span>{t(`gate.rule.${id}`)}</span>
        </label>
      ))}
      <Button variant="primary" onClick={onCheck}>
        {t('gate.check.cta')}
      </Button>
      <Button variant="secondary" onClick={onBack}>
        {t('gate.check.back')}
      </Button>
      {result?.kind === 'stop' && (
        <div className="notice-box" role="status">
          <h3>{t('gate.stop.title')}</h3>
          <p>{t('gate.stop.body')}</p>
          <p>{t('gate.stop.callback')}</p>
        </div>
      )}
      {result?.kind === 'no-pattern' && (
        <div className="notice-box" role="status">
          <h3>{t('gate.none.title')}</h3>
          <p>{t('gate.none.body')}</p>
        </div>
      )}
    </section>
  );
}
