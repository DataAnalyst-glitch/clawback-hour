// hero-path R4.1 to R4.6, R6.4 (task 7.2): the complaint packet. The person copies each value into the official form
// themselves. The screen sends nothing, has no form and no share button. A value that packetRows withheld never shows.
// The state (copied, failed) lives in the caller. The screen draws its own helpline bar and Read aloud.
import type { Helpline } from '@clawback/core';
import type { Pack } from '@clawback/packs';
import { Button } from '@clawback/ui-kit';
import { ArrowLeftIcon } from '@clawback/ui-kit/icons/arrow-left-icon';
import { CopyIcon } from '@clawback/ui-kit/icons/copy-icon';
import { GlobeIcon } from '@clawback/ui-kit/icons/globe-icon';
import { ScreenHeading } from '../a11y/screen-heading';
import { reportOnline } from '../help/report-online';
import type { Translate } from '../i18n/translate';
import { ReadAloud } from '../read-aloud/read-aloud';
import { HelplineBar } from '../ritual/helpline-bar';
import type { PacketEntry } from './packet-rows';
import './paper.css';

const COPY_FAILED = 'E-COPY-FAILED';

export function PacketScreen({
  t,
  pack,
  helpline,
  rows,
  copied,
  failed,
  onCopy,
  onBack,
  onBackToSteps,
}: {
  readonly t: Translate;
  readonly pack: Pack;
  readonly helpline: Helpline;
  readonly rows: readonly PacketEntry[];
  readonly copied: string | null;
  readonly failed: string | null;
  readonly onCopy: (caseField: string) => void;
  readonly onBack: () => void;
  /** ui-calm-polish R9.5 */
  readonly onBackToSteps?: () => void;
}) {
  const portal = reportOnline(pack);
  return (
    <>
      <section className="paper" aria-labelledby="packet-title">
        <ScreenHeading id="packet-title">{t('packet.title')}</ScreenHeading>
        <ReadAloud t={t} screen={{ id: 'packet' }} pack={pack} />
        <p>{t('packet.hint')}</p>
        <ul className="packet-list">
          {rows.map((row, index) => (
            <li key={`${row.caseField}-${String(index)}`} className="packet-row">
              <p className="packet-field">{row.portalField}</p>
              {row.value === null ? (
                <p className="packet-fill">{t('packet.toFill')}</p>
              ) : (
                <>
                  <p className="packet-value">{row.value}</p>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      onCopy(row.caseField);
                    }}
                    icon={<CopyIcon size={20} />}
                  >
                    {t('packet.copy', { field: row.portalField })}
                  </Button>
                  {copied === row.caseField && (
                    <p className="packet-copied" role="status">
                      {t('packet.copied')}
                    </p>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
        {failed !== null && (
          <div className="notice-box" role="status">
            <p>{t('packet.error.E-COPY-FAILED')}</p>
            <p className="hint">{COPY_FAILED}</p>
          </div>
        )}
        {portal !== null && (
          <a className="button button-secondary" href={portal.url}>
            <GlobeIcon size={20} />
            {t('packet.portal.link')}
          </a>
        )}
        <Button variant="primary" onClick={onBack} icon={<ArrowLeftIcon size={20} />}>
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
