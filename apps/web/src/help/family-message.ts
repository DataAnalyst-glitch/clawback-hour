// inclusive-ui R4.4, R4.8, P6 (task 5.1): the ready message for a family member. It takes no case data: the only
// values are the pack helpline and the official portal, so nothing about the person can be in it.
import type { Translate } from '../i18n/translate';

export function familyMessage(t: Translate, helpline: string, portal: string): string {
  // No portal link: use the text without the report-online sentence, never a broken sentence.
  if (portal === '') return t('help.family.textNoPortal', { helpline });
  return t('help.family.text', { helpline, portal });
}
