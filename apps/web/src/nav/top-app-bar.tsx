// ui-final-polish R1.1, R1.2, R1.4, R1.6 (task 3.1): the top app bar. Back, a label, Home. The label is a <p>, not a heading.
import { Button } from '@clawback/ui-kit';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { HomeIcon } from '@clawback/ui-kit/icons/home-icon';
import type { Translate } from '../i18n/translate';
import type { BarModel } from './top-bar-model';

export function TopAppBar({
  t,
  model,
  onBack,
  onHome,
}: {
  readonly t: Translate;
  readonly model: BarModel;
  readonly onBack: () => void;
  readonly onHome: () => void;
}) {
  return (
    <nav className="top-bar" aria-label={t('nav.bar.region')}>
      {model.showBack ? (
        <Button variant="secondary" onClick={onBack} icon={<ArrowLeftIcon size={20} />}>
          {t('ritual.nav.back')}
        </Button>
      ) : (
        <span className="top-bar-spacer" aria-hidden="true" />
      )}
      <p className="top-bar-label">{t(model.labelKey, model.labelValues)}</p>
      <Button variant="secondary" onClick={onHome} icon={<HomeIcon size={20} />}>
        {t('nav.bar.home')}
      </Button>
    </nav>
  );
}
