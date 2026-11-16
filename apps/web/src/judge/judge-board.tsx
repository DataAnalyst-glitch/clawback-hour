// judge-board R1.1, R1.4, R5.2 (task 1.2): the judge page. It adds no main and no h1 (the shell has them).
// Five sections, a way back to the app, and Read aloud for the intro. No storage, no network.
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { useEffect, useRef } from 'react';
import { HeadingRefProvider, ScreenHeading } from '../a11y/screen-heading';
import type { Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';
import { JudgeCoven } from './judge-coven';
import { JudgeDrill } from './judge-drill';
import { JudgeLab } from './judge-lab';
import { JudgeLedger } from './judge-ledger';
import { JudgeSeal } from './judge-seal';

export function JudgeBoard({ t }: { readonly t: Translate }) {
  // judge-board R1.6: opening /judge is a page load of its own, so focus moves to the heading once, on mount.
  // The hero screens move focus only on a change (use-screen-focus.ts), so this board does it here.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <HeadingRefProvider value={heading}>
      <div className="judge-board">
        <div className="judge-moon" aria-hidden="true" />
        <section aria-labelledby="judge-title">
          <ScreenHeading id="judge-title">{t('judge.title')}</ScreenHeading>
          <ReadAloud t={t} screen={{ id: 'judge' }} />
          <p>{t('judge.intro')}</p>
          <a className="button button-secondary" href="/">
            <ArrowLeftIcon size={20} />
            {t('judge.back')}
          </a>
        </section>
        <JudgeLab t={t} />
        <JudgeSeal t={t} />
        <JudgeLedger t={t} />
        <JudgeDrill t={t} />
        <JudgeCoven t={t} />
      </div>
    </HeadingRefProvider>
  );
}
