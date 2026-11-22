// hero-path R3.1 to R3.6, R6.4 (task 6.2): the case card. It shows the next step and the dates to know.
// Every date row has the check sentence beside it. No clock, no countdown: a date is a calendar date.
// The screen draws its own helpline bar, "Cannot call? Report online" (inside the bar) and Read aloud.
import type { Helpline } from '@clawback/core';
import type { Pack } from '@clawback/packs';
import { Button } from '@clawback/ui-kit';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { ArrowRightIcon } from '@clawback/ui-kit/icons/arrow-right-icon';
import { CheckIcon } from '@clawback/ui-kit/icons/check-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import { previewText } from '../country/preview-text';
import type { AppLocale, Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';
import { HelplineBar } from '../ritual/helpline-bar';
import { NewCaseControl } from '../ritual/new-case-control';
import { cardView } from './case-card';
import type { DeadlineRow } from './deadline-rows';
import './paper.css';

function countOf(pack: Pack, id: string): Readonly<Record<string, number>> {
  const rule = pack.deadlines.find((d) => d.id === id)?.rule;
  if (rule === undefined || rule === 'asap') return {};
  return { count: 'workingDays' in rule ? rule.workingDays : rule.months };
}

function formatDate(iso: string, locale: AppLocale, country: string): string {
  const time = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(time)) return iso;
  return new Intl.DateTimeFormat(`${locale}-${country}`, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(time);
}

export function CaseCard({
  t,
  locale,
  pack,
  helpline,
  nextStepId,
  incidentDate,
  onOpenPacket,
  onOpenSeal,
  onStartNew,
  onBackToSteps,
}: {
  readonly t: Translate;
  readonly locale: AppLocale;
  readonly pack: Pack;
  readonly helpline: Helpline;
  readonly nextStepId: string | null;
  readonly incidentDate: string | null;
  readonly onOpenPacket: () => void;
  readonly onOpenSeal: () => void;
  readonly onStartNew?: () => void;
  /** ui-calm-polish R9.5 */
  readonly onBackToSteps?: () => void;
}) {
  const view = cardView({ pack, nextStepId, incidentDate, locale });

  const packText = (key: string, params: Readonly<Record<string, string | number>> = {}) => {
    const text = previewText(pack, locale, key, params);
    return text === null ? null : <span lang={text.lang}>{text.text}</span>;
  };

  const status = (row: DeadlineRow) => {
    switch (row.outcome.kind) {
      case 'due':
        return <p className="card-date">{t('card.date.due', { date: row.outcome.dateText })}</p>;
      case 'unknown':
        return <p className="card-date">{t('card.date.unknown')}</p>;
      case 'error':
        return <p className="card-date">{t('ritual.error.generic')}</p>;
      case 'asap':
        return null;
    }
  };

  return (
    <>
      <section className="paper" aria-labelledby="card-title">
        <ScreenHeading id="card-title">{t('card.title')}</ScreenHeading>
        <ReadAloud t={t} screen={{ id: 'card' }} pack={pack} />
        <div className="card-block">
          <h3>{t('card.next.title')}</h3>
          <p>
            {view.next.kind === 'step'
              ? (packText(view.next.titleKey) ?? t('read.step.title'))
              : t('card.next.none')}
          </p>
        </div>
        <div className="card-block">
          <h3>{t('card.dates.title')}</h3>
          <ul className="card-list">
            {view.rows.map((row, index) => (
              <li key={`${row.id}-${String(index)}`}>
                <p>{packText(row.messageKey, countOf(pack, row.id))}</p>
                {status(row)}
                <p className="hint">{t('card.date.check')}</p>
                {row.sourceUrl !== null && (
                  <p className="hint">
                    <a href={row.sourceUrl} rel="noopener noreferrer">
                      {t('card.source.link')}
                    </a>{' '}
                    {t('preview.asOf', { date: formatDate(row.asOf, locale, pack.meta.country) })}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
        <Button variant="primary" onClick={onOpenPacket} icon={<ArrowRightIcon size={20} />}>
          {t('card.packet.cta')}
        </Button>
        <Button variant="secondary" onClick={onOpenSeal} icon={<CheckIcon size={20} />}>
          {t('card.seal.cta')}
        </Button>
        {onBackToSteps !== undefined && (
          <Button variant="secondary" onClick={onBackToSteps} icon={<ArrowLeftIcon size={20} />}>
            {t('ritual.nav.backToSteps')}
          </Button>
        )}
        {onStartNew !== undefined && <NewCaseControl t={t} onConfirm={onStartNew} />}
      </section>
      <HelplineBar t={t} helpline={helpline} pack={pack} />
    </>
  );
}
