// hero-path R5.1 to R5.5, R6.4 (tasks 8.1, 8.2): the case seal. It shows the seal code and the number of events,
// checks the seal when asked, and runs a demo on a copy. It never shows event contents. The state (checked, demo)
// lives in the caller. The screen draws its own helpline bar and Read aloud.
import type { Helpline } from '@clawback/core';
import type { Pack } from '@clawback/packs';
import { Button } from '@clawback/ui-kit';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { CheckIcon } from '@clawback/ui-kit/icons/check-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import type { Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';
import { HelplineBar } from '../ritual/helpline-bar';
import { useState } from 'react';
import './paper.css';
import { SealMark } from './seal-mark';
import { isBroken, type SealView } from './seal-view';
import type { TamperDemo } from './tamper-copy';

export function SealScreen({
  t,
  pack,
  helpline,
  view,
  checked,
  demo,
  onCheck,
  onDemo,
  onBack,
  onBackToSteps,
}: {
  readonly t: Translate;
  readonly pack: Pack;
  readonly helpline: Helpline;
  readonly view: SealView;
  readonly checked: boolean;
  readonly demo: TamperDemo | null;
  readonly onCheck: () => void;
  readonly onDemo: () => void;
  readonly onBack: () => void;
  /** ui-calm-polish R9.5 */
  readonly onBackToSteps?: () => void;
}) {
  // seal-crack R5.2, R6.1: sound is off on every visit and lives in memory only. checkId goes up on each check, so
  // each failed check is announced and played once.
  const [soundOn, setSoundOn] = useState(false);
  const [checkId, setCheckId] = useState(0);
  const broken = checked && isBroken(view);
  return (
    <>
      <section aria-labelledby="seal-title">
        <ScreenHeading id="seal-title">{t('seal.title')}</ScreenHeading>
        <ReadAloud t={t} screen={{ id: 'seal' }} pack={pack} />
        <p>{t('seal.body')}</p>
        <div className="card-block">
          <p className="hint">{t('seal.head.label')}</p>
          <p className="seal-code">{view.head}</p>
          <p>{t('seal.events', { count: String(view.count) })}</p>
        </div>
        {view.code === 'OK' && (
          <>
            <p className="seal-stamp">{t('seal.stamp.label')}</p>
            <p className="hint">{t('seal.stamp.note')}</p>
          </>
        )}
        <SealMark t={t} broken={broken} checkId={checkId} soundOn={soundOn} onSound={setSoundOn} />
        <Button
          variant="primary"
          onClick={() => {
            setCheckId((n) => n + 1);
            onCheck();
          }}
          icon={<CheckIcon size={20} />}
        >
          {t('seal.check.cta')}
        </Button>
        {checked && (
          <div className="notice-box" role="status">
            {view.code === 'OK' ? (
              <p>{t('seal.check.ok')}</p>
            ) : (
              <>
                <p>{t('seal.check.fail')}</p>
                <p className="hint">{t('seal.check.code', { code: view.code })}</p>
              </>
            )}
          </div>
        )}
        {view.count === 0 ? (
          <p>{t('seal.tamper.empty')}</p>
        ) : (
          <Button variant="secondary" onClick={onDemo}>
            {t('seal.tamper.cta')}
          </Button>
        )}
        {view.count > 0 && demo?.kind === 'done' && (
          <div className="notice-box" role="status">
            {!demo.copyPasses && <p>{t('seal.tamper.result')}</p>}
            <p>{demo.originalPasses ? t('seal.tamper.original') : t('seal.check.fail')}</p>
          </div>
        )}
        <Button variant="secondary" onClick={onBack} icon={<ArrowLeftIcon size={20} />}>
          {t('card.back')}
        </Button>
        {onBackToSteps !== undefined && (
          <Button variant="secondary" onClick={onBackToSteps} icon={<ArrowLeftIcon size={20} />}>
            {t('ritual.nav.backToSteps')}
          </Button>
        )}
      </section>
      <HelplineBar t={t} helpline={helpline} pack={pack} />
    </>
  );
}
