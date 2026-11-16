// judge-board R5.2 to R5.4 (task 5.2): the Coven. Eight agents with a decorative picture, the themed name and the
// plain role in brackets, then the seven repo paths of "How Kiro built this" as text.
import type { Translate } from '../i18n/translate';
import { COVEN, KIRO_FACTS } from './coven';

const PICTURE_SIZE = 96;

export function JudgeCoven({ t }: { readonly t: Translate }) {
  return (
    <section aria-labelledby="judge-coven-title" className="judge-section">
      <h2 id="judge-coven-title">{t('judge.coven.title')}</h2>
      <p>{t('judge.coven.intro')}</p>
      <ul className="judge-coven-list">
        {COVEN.map((agent) => (
          <li key={agent.id} className="judge-coven-card">
            <img
              className="judge-coven-img"
              src={agent.picture}
              alt=""
              width={PICTURE_SIZE}
              height={PICTURE_SIZE}
            />
            <p>{`${agent.name} (${t(agent.roleKey)})`}</p>
          </li>
        ))}
      </ul>
      <h3>{t('judge.coven.how.title')}</h3>
      <dl className="judge-how">
        {KIRO_FACTS.map((fact) => (
          <div key={fact.path}>
            <dt>{t(fact.labelKey)}</dt>
            <dd>
              <code>{fact.path}</code>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
