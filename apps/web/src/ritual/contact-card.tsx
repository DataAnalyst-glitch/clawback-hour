// golden-hour-ritual R4.3, R7.1 (task 3.2): a contact from the pack. A phone opens the dialer, a link opens the
// official page in the browser, anything else is shown as text. The app sends nothing to any of them.
import type { ContactView } from '@clawback/packs';
import type { Translate } from '../i18n/translate';
import { contactAction } from './contact-action';

export function ContactCard({
  t,
  contact,
}: {
  readonly t: Translate;
  readonly contact: ContactView;
}) {
  const action = contactAction(contact);
  return (
    <div className="contact">
      <p>{contact.purpose}</p>
      <p className="hint">{contact.name}</p>
      {action.kind === 'dial' && (
        <a className="button button-secondary" href={action.href}>
          {t('ritual.contact.call', { value: contact.value })}
        </a>
      )}
      {action.kind === 'open' && (
        <a
          className="button button-secondary"
          href={action.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('ritual.contact.open')}
        </a>
      )}
      {action.kind === 'text' && <p className="contact-text">{action.text}</p>}
    </div>
  );
}
