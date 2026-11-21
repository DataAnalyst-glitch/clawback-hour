// ui-calm-polish R9.4, R9.12 to R9.14 (task 3.11): the screen shown after a reload with a saved case. One primary
// action (Continue) and one quiet one (Start a new case). It draws no helpline bar (HeroApp does) and writes nothing.
import { Button } from '@clawback/ui-kit';
import { ArrowRightIcon } from '@clawback/ui-kit/icons/arrow-right-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import type { Translate } from '../i18n/translate';
import { NewCaseControl } from './new-case-control';

export function ResumeChoice({
  t,
  onContinue,
  onStartNew,
}: {
  readonly t: Translate;
  readonly onContinue: () => void;
  readonly onStartNew: () => void;
}) {
  return (
    <section aria-labelledby="resume-title">
      <ScreenHeading id="resume-title">{t('ritual.resume.title')}</ScreenHeading>
      <p>{t('ritual.resume.body')}</p>
      <Button variant="primary" onClick={onContinue} icon={<ArrowRightIcon size={20} />}>
        {t('ritual.resume.continue')}
      </Button>
      <NewCaseControl t={t} onConfirm={onStartNew} />
    </section>
  );
}
