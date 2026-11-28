// golden-hour-ritual R2.1 to R2.4, R3.2, R3.3 (task 3.2; ui-calm-polish task 3.2): one screen to tell what
// happened and check each detail. A free-text box and "Fill the fields from my message". The helper is optional:
// if it is down, slow or refuses, the person sees a calm message and the fields below stay open for manual entry (R2.3).
// All seven fields are always shown. A field the helper proposed has a "This is correct" button; a typed value
// needs no button (the step hold catches edited values).
// The typed message is held in this screen only and is cleared after reading. It is never stored (safety rule 1).
// D124 (T-218, T-220, 19 Nov 2026): when the helper on this device is not ready, or its answer could not be used,
// and the person has not agreed to cloud help yet, a calm panel shows the exact masked text that would be sent
// (the same string the helper sends) with two choices. Only "Use cloud help for this message" records consent
// and tries again with that same text. After an answer, one line says where it was made and how long it took.
import { useEffect, useRef, useState } from 'react';
import { useAnnounce } from '../a11y/announcer';
import { DETAIL_KEYS, type DetailKey } from './details';
import { inputModeOf, referenceHint } from './field-input';
import { formatRupees as inRupees } from './format-amount';
import { paymentModeOf } from './session';
import { errorMessageKey } from './error-text';
import {
  EXTRACTION_TIMEOUT_MS,
  ON_DEVICE_EXTRACTION_TIMEOUT_MS,
  runExtraction,
  textForHelper,
  type ManualCode,
} from './extraction-port';
import { grantCloudConsent, portFor, warmHelper, type HelperAnswer } from './ai-ports';
import { browserScheduler } from './scheduler';
import type { ScreenProps } from './screen-props';

const BADGE_KEY: Readonly<Record<HelperAnswer['source'], string>> = {
  device: 'ritual.details.badge.device',
  cloud: 'ritual.details.badge.cloud',
  unknown: 'ritual.details.badge.unknown',
};

// D147 (28 Nov 2026): one decorative icon per source. Each icon is an SVG with no text, hidden from screen readers;
// the translated sentence next to it carries the meaning.
// A plain function, not a component, so the element tree the screen returns contains the icon itself.
function badgeIcon(source: HelperAnswer['source']) {
  const common = {
    viewBox: '0 0 16 16',
    width: 16,
    height: 16,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    focusable: 'false',
    'aria-hidden': true,
  } as const;
  return (
    <span className="ai-badge-icon" data-icon={source} aria-hidden={true}>
      <svg {...common}>
        {source === 'device' && <rect x="4" y="1.5" width="8" height="13" rx="1.5" />}
        {source === 'cloud' && (
          <path d="M4.5 12.5h7a3 3 0 0 0 .4-5.97A4 4 0 0 0 4.3 6.3 2.8 2.8 0 0 0 4.5 12.5z" />
        )}
        {source === 'unknown' && <circle cx="8" cy="8" r="6" />}
      </svg>
    </span>
  );
}

function seconds(latencyMs: number, locale: string): string {
  return new Intl.NumberFormat(`${locale}-IN`, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(latencyMs / 1000);
}

export function DetailsBody(props: ScreenProps) {
  const { t, locale, view, send } = props;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState<ManualCode | null>(null);
  const [declined, setDeclined] = useState(false);
  /** The exact masked text the cloud would get, while the consent panel is open. */
  const [offer, setOffer] = useState<string | null>(null);
  const [cloudAgreed, setCloudAgreed] = useState(false);
  const [badge, setBadge] = useState<HelperAnswer | null>(null);
  const offerHeading = useRef<HTMLHeadingElement>(null);
  const announce = useAnnounce();

  useEffect(() => {
    if (offer !== null) offerHeading.current?.focus();
  }, [offer]);

  // smoke-fixes R1.1 to R1.4 (D144 a): warm the on-device model in the background; destroyed when the person leaves.
  useEffect(() => {
    const warm = warmHelper(typeof window === 'undefined' ? '' : window.location.search);
    return () => {
      warm.release();
    };
  }, []);

  const extract = async (source: string, agreed: boolean): Promise<void> => {
    setBusy(true);
    setManual(null);
    setDeclined(false);
    setBadge(null);
    const heard: { meta: HelperAnswer | null } = { meta: null };
    const port = portFor(window.location.search, undefined, {
      onAnswer: (meta) => {
        heard.meta = meta;
      },
    });
    // Before consent the request is on-device only (D143 (a)); after consent it may reach the cloud (8 s, unchanged).
    const outcome = await runExtraction(port, source, locale, {
      scheduler: browserScheduler,
      timeoutMs: agreed ? EXTRACTION_TIMEOUT_MS : ON_DEVICE_EXTRACTION_TIMEOUT_MS,
    });
    setBusy(false);
    if (outcome.kind === 'proposed') {
      setText('');
      setOffer(null);
      setBadge(heard.meta);
      send({ type: 'proposeFields', fields: outcome.fields });
      return;
    }
    const deviceUnusable =
      outcome.code === 'E-AI-NO-DEVICE' ||
      (outcome.code === 'E-AI-INVALID' && heard.meta?.source === 'device');
    if (!agreed && deviceUnusable) {
      setOffer(textForHelper(source));
    } else {
      setManual(outcome.code);
    }
  };

  const acceptCloud = async (masked: string): Promise<void> => {
    setOffer(null);
    try {
      await grantCloudConsent();
    } catch {
      // The consent code could not load (offline before it was cached): manual path, nothing was sent.
      setManual('E-KILL-SWITCH');
      return;
    }
    setCloudAgreed(true);
    await extract(masked, true);
  };

  const shown: readonly DetailKey[] = DETAIL_KEYS;

  const formats = props.pack.refFormats;
  const mode = paymentModeOf(view.details);
  const hint = referenceHint(mode, view.details.reference?.value ?? '', formats);
  const referenceMessage =
    hint.kind === 'format'
      ? `${t('ritual.reference.format', { digits: hint.digits })} ${t('ritual.reference.check', { digits: hint.digits })}`
      : null;
  useEffect(() => {
    if (referenceMessage !== null) announce(referenceMessage);
  }, [referenceMessage, announce]);

  return (
    <div>
      <div className="field">
        <label htmlFor="describe">{t('ritual.details.describe.label')}</label>
        <p className="hint" id="describe-hint">
          {t('ritual.details.describe.hint')}
        </p>
        <textarea
          id="describe"
          rows={4}
          autoComplete="off"
          inputMode="text"
          value={text}
          aria-describedby="describe-hint"
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
        <button
          type="button"
          className="button button-secondary"
          disabled={busy || offer !== null || text.trim() === ''}
          onClick={() => {
            void extract(text, cloudAgreed);
          }}
        >
          {t('ritual.details.extract')}
        </button>
        {busy && (
          <p role="status">
            {t(cloudAgreed ? 'ritual.details.extracting' : 'ritual.details.extracting.device')}
          </p>
        )}
        {busy && !cloudAgreed && <p role="status">{t('ritual.details.extracting.wait')}</p>}
        {manual !== null && <p role="status">{t(errorMessageKey(manual))}</p>}
        {declined && <p role="status">{t('ritual.details.manual')}</p>}
        {offer !== null && (
          <section className="notice-box" aria-labelledby="cloud-offer-title">
            <h3 id="cloud-offer-title" ref={offerHeading} tabIndex={-1}>
              {t('ritual.cloud.title')}
            </h3>
            <p>{t('ritual.cloud.body')}</p>
            <p className="hint">{t('ritual.cloud.preview')}</p>
            <pre className="cloud-preview" data-testid="cloud-preview">
              {offer}
            </pre>
            <button
              type="button"
              className="button button-secondary"
              disabled={busy}
              onClick={() => {
                void acceptCloud(offer);
              }}
            >
              {t('ritual.cloud.use')}
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={busy}
              onClick={() => {
                setOffer(null);
                setDeclined(true);
              }}
            >
              {t('ritual.cloud.decline')}
            </button>
          </section>
        )}
      </div>
      {badge !== null && (
        <p
          className={`hint ai-badge ai-badge-${badge.source}`}
          data-testid="ai-source"
          data-source={badge.source}
        >
          {badgeIcon(badge.source)}
          {t(BADGE_KEY[badge.source], { seconds: seconds(badge.latencyMs, locale) })}
        </p>
      )}
      {shown.map((key) => {
        const field = view.details[key];
        const label = t(`ritual.details.field.${key}`);
        return (
          // The group is named by the label text through `title`, not aria-labelledby: a Playwright getByLabel
          // would match both the group and the input if the group pointed at the label.
          <div className="field" key={key} role="group" title={label}>
            <label htmlFor={`field-${key}`}>{label}</label>
            <input
              id={`field-${key}`}
              type="text"
              autoComplete="off"
              inputMode={inputModeOf(key, mode, formats)}
              aria-invalid={key === 'reference' && referenceMessage !== null ? true : undefined}
              aria-describedby={
                key === 'reference' && referenceMessage !== null
                  ? 'field-reference-hint'
                  : undefined
              }
              value={field?.value ?? ''}
              onChange={(event) => {
                send({ type: 'enterField', key, value: event.target.value });
              }}
            />
            {key === 'reference' && referenceMessage !== null && (
              <p id="field-reference-hint" className="hint field-error">
                {referenceMessage}
              </p>
            )}
            {key === 'amount' && inRupees(field?.value, locale) !== null && (
              <p className="hint">{inRupees(field?.value, locale)}</p>
            )}
            {field?.status === 'proposed' && <p className="hint">{t('ritual.details.proposed')}</p>}
            {field?.unverified === true && <p className="hint">{t('ritual.details.unverified')}</p>}
            {field?.status === 'proposed' && (
              <button
                type="button"
                className="button button-secondary"
                aria-label={`${t('ritual.details.confirm')}: ${label}`}
                onClick={() => {
                  send({ type: 'confirmField', key, value: field.value });
                }}
              >
                {t('ritual.details.confirm')}
              </button>
            )}
            {field?.status === 'confirmed' && (
              <p className="confirmed">{t('ritual.details.confirmed')}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
