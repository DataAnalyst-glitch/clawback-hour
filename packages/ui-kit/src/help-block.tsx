// inclusive-ui R4.2 to R4.6, R2.8 (task 5.3): "Cannot call? Report online" and the Family message. Presentational.
// The message is read-only text. The button hands it to the share sheet or the clipboard in the app; this block
// sends nothing and calls nobody.
import { Button } from './button';
import { CopyIcon } from './icons/copy-icon';
import { GlobeIcon } from './icons/globe-icon';
import { ShareIcon } from './icons/share-icon';

export interface HelpReport {
  readonly url: string;
  readonly sourceUrl: string;
  readonly sourceLabel: string;
  readonly checked: string;
}

export function HelpBlock({
  title,
  reportLabel,
  report,
  message,
  hint,
  actionKind,
  actionLabel,
  onAction,
  failed,
}: {
  readonly title: string;
  readonly reportLabel: string;
  readonly report: HelpReport | null;
  readonly message: string;
  readonly hint: string;
  readonly actionKind: 'share' | 'copy';
  readonly actionLabel: string;
  readonly onAction: () => void;
  readonly failed?: string;
}) {
  return (
    <section className="help-block">
      <h3>{title}</h3>
      {report !== null && (
        <>
          <a className="button button-secondary" href={report.url}>
            <GlobeIcon size={20} />
            {reportLabel}
          </a>
          <p className="hint">
            <a href={report.sourceUrl}>{report.sourceLabel}</a> {report.checked}
          </p>
        </>
      )}
      <p className="family-message">{message}</p>
      {failed !== undefined && <p>{failed}</p>}
      <p className="hint">{hint}</p>
      <Button
        variant="secondary"
        onClick={onAction}
        icon={actionKind === 'share' ? <ShareIcon size={20} /> : <CopyIcon size={20} />}
      >
        {actionLabel}
      </Button>
    </section>
  );
}
