// golden-hour-ritual R7.1, R7.2 (task 3.2): the optional online complaint. The official page opens in the browser and
// the person copies the values themselves. The app never sends or submits anything.
import { ContactCard } from './contact-card';
import { portalFields } from './contact-action';
import { portalValues } from './portal-values';
import type { ScreenProps } from './screen-props';
import { stepContact } from './step-content';

export function PortalBody({ t, locale, pack, view }: ScreenProps) {
  const contact = stepContact(pack, locale, 'portal-complaint');
  const fields = portalFields(pack.packetFields, portalValues(view.details, view.ackRef));
  return (
    <div>
      {contact !== null && <ContactCard t={t} contact={contact} />}
      <h3>{t('ritual.portal.title')}</h3>
      <p className="hint">{t('ritual.portal.hint')}</p>
      <dl className="portal-fields">
        {fields.map((field) => (
          <div key={field.portalField}>
            <dt>{field.portalField}</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
