// ui-final-polish R8.3 to R8.5: an Outline_Button "Install app", drawn by the shell footer only.
import type { Translate } from './i18n/translate';

export interface InstallButtonProps {
  readonly t: Translate;
  readonly canInstall: boolean;
  readonly standalone?: boolean;
  readonly onInstall: () => void;
}

export function InstallButton({
  t,
  canInstall,
  standalone = false,
  onInstall,
}: InstallButtonProps) {
  if (!canInstall || standalone) return null;
  return (
    <p>
      <button type="button" className="button button-secondary" onClick={onInstall}>
        {t('install.cta')}
      </button>
      <span className="hint">{t('install.hint')}</span>
    </p>
  );
}
