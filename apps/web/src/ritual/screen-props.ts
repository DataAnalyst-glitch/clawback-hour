// golden-hour-ritual (task 3.2): the props every ritual screen receives.
import type { Pack } from '@clawback/packs';
import type { AppLocale, Translate } from '../i18n/translate';
import type { Command, SessionView } from './session';

export interface ScreenProps {
  readonly t: Translate;
  readonly locale: AppLocale;
  readonly pack: Pack;
  readonly view: SessionView;
  readonly send: (command: Command) => void;
}
