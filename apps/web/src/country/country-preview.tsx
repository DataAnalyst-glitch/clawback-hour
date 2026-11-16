// hero-path R2.4 to R2.6, R2.9, R2.10 (task 3.1): the data-only Preview for a country that is not full flow.
// It shows verified items only, each with its source link and checked date. No steps, no progress, no 1930.
import type { CountryCode, Pack } from '@clawback/packs';
import { Button } from '@clawback/ui-kit';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import type { AppLocale, Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';
import { contactAction } from '../ritual/contact-action';
import { HelplineBar } from '../ritual/helpline-bar';
import type { CountryOption } from './country-list';
import { CountryPicker } from './country-picker';
import { previewFacts, type PreviewContact, type PreviewDeadline } from './preview-facts';
import { previewText } from './preview-text';

function formatDate(iso: string, locale: AppLocale, country: CountryCode): string {
  const time = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(time)) return iso;
  return new Intl.DateTimeFormat(`${locale}-${country}`, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(time);
}

function ruleCount(rule: unknown): number | undefined {
  if (typeof rule !== 'object' || rule === null) return undefined;
  const bag = rule as Readonly<Record<string, unknown>>;
  for (const key of ['months', 'workingDays']) {
    const value = Object.hasOwn(bag, key) ? bag[key] : undefined;
    if (typeof value === 'number') return value;
  }
  return undefined;
}

export function CountryPreview({
  t,
  locale,
  pack,
  country,
  options,
  onCountry,
  onBack,
}: {
  readonly t: Translate;
  readonly locale: AppLocale;
  readonly pack: Pack;
  readonly country: CountryCode;
  readonly options: readonly CountryOption[];
  readonly onCountry: (code: CountryCode) => void;
  readonly onBack: () => void;
}) {
  const facts = previewFacts(pack);
  const empty = facts.contacts.length === 0 && facts.deadlines.length === 0;

  const packText = (key: string, params: Readonly<Record<string, string | number>> = {}) => {
    const text = previewText(pack, locale, key, params);
    if (text === null) return null;
    return (
      <>
        <p lang={text.lang}>{text.text}</p>
        {text.englishOnly && <span className="hint">{t('preview.englishOnly')}</span>}
      </>
    );
  };

  const source = (url: string, asOf: string) => (
    <p className="hint">
      <a href={url}>{t('preview.source.link')}</a>{' '}
      {t('preview.asOf', { date: formatDate(asOf, locale, country) })}
    </p>
  );

  const contact = (item: PreviewContact) => {
    const action = contactAction({ type: item.type, value: item.value });
    return (
      <li key={item.id}>
        <h4>{item.name}</h4>
        {packText(item.purposeKey, { value: item.value })}
        {action.kind === 'open' ? <a href={action.href}>{item.value}</a> : <p>{item.value}</p>}
        {source(item.sourceUrl, item.asOf)}
      </li>
    );
  };

  const deadline = (item: PreviewDeadline) => {
    const count = ruleCount(item.rule);
    return (
      <li key={item.id}>
        {packText(item.messageKey, count === undefined ? {} : { count })}
        {item.effectiveFrom !== undefined && (
          <p>{t('preview.effective', { date: formatDate(item.effectiveFrom, locale, country) })}</p>
        )}
        {source(item.sourceUrl, item.asOf)}
      </li>
    );
  };

  return (
    <section aria-labelledby="preview-title">
      <ScreenHeading id="preview-title">{t('picker.preview.label')}</ScreenHeading>
      <ReadAloud t={t} screen={{ id: 'preview' }} />
      <p>{t('preview.body')}</p>
      <CountryPicker t={t} value={country} options={options} onChange={onCountry} />
      {empty && <p>{t('preview.empty')}</p>}
      {facts.contacts.length > 0 && (
        <div>
          <h3>{t('preview.contacts.title')}</h3>
          <ul>{facts.contacts.map(contact)}</ul>
        </div>
      )}
      {facts.deadlines.length > 0 && (
        <div>
          <h3>{t('preview.deadlines.title')}</h3>
          <ul>{facts.deadlines.map(deadline)}</ul>
        </div>
      )}
      {facts.helpline === null ? (
        <p>{t('preview.bank.text')}</p>
      ) : (
        <HelplineBar
          t={t}
          pack={pack}
          helpline={{
            label: facts.helpline.name,
            number: facts.helpline.value,
            sourceUrl: facts.helpline.sourceUrl,
            asOf: facts.helpline.asOf,
          }}
        />
      )}
      <Button variant="secondary" onClick={onBack} icon={<ArrowLeftIcon size={20} />}>
        {t('preview.back')}
      </Button>
    </section>
  );
}
