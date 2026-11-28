// tech.md mobile budgets, judge-board R1.1 pattern (F-046): every screen after the Pause Gate, in one chunk that
// loads after the first screen. The Gate, the start screen and the helpline bar stay in the entry chunk.
// golden-hour-ritual R1.2 (step screens), hero-path R3.1 to R5.x (case card, packet, seal), R2.x (country
// preview, Check). Each route below only moves a calculation that used to sit in HeroApp (packet rows, seal view,
// tamper demo, Check verdict, incident date) next to its screen, so those helpers leave the entry chunk too.
// Nothing a person sees changes.
import type { ComponentProps } from 'react';
import { CaseCard, incidentDateOf } from './case/case-card';
import { copyToBrowserClipboard } from './case/copy-port';
import { incidentDescription } from './case/incident-description';
import { packetRows } from './case/packet-rows';
import { PacketScreen } from './case/packet-screen';
import { SealScreen } from './case/seal-screen';
import { sealView } from './case/seal-view';
import { runTamperDemo, type TamperDemo } from './case/tamper-copy';
import { CATALOGS } from './i18n/catalogs';
import type { AppLocale } from './i18n/translate';
import { pauseVerdict, type PauseVerdict } from './gate/pause-check';
import { PauseCheck } from './gate/pause-check-screen';

export { CountryPreview } from './country/country-preview';
export { StepScreen } from './ritual/step-screen';

export function CardRoute({
  details,
  ...props
}: Omit<ComponentProps<typeof CaseCard>, 'incidentDate'> & {
  readonly details: Parameters<typeof incidentDateOf>[0];
}) {
  return <CaseCard {...props} incidentDate={incidentDateOf(details)} />;
}

export function PacketRoute({
  details,
  ackRef,
  locale,
  onCopied,
  ...props
}: Omit<ComponentProps<typeof PacketScreen>, 'rows' | 'onCopy'> & {
  readonly details: Parameters<typeof packetRows>[1];
  readonly ackRef: Parameters<typeof packetRows>[2];
  /** The language, for the "Incident description" sentences (smoke-fixes R3.1). */
  readonly locale: AppLocale;
  /** Called after a copy: the field that was copied, or the field that failed. */
  readonly onCopied: (copied: string | null, failed: string | null) => void;
}) {
  const description = incidentDescription({ catalog: CATALOGS[locale], locale, details });
  const rows = packetRows(props.pack, details, ackRef, { description });
  return (
    <PacketScreen
      {...props}
      rows={rows}
      onCopy={(caseField) => {
        const row = rows.find((entry) => entry.caseField === caseField);
        if (row === undefined || row.value === null) return;
        void copyToBrowserClipboard(row.value).then((result) => {
          onCopied(result.ok ? caseField : null, result.ok ? null : caseField);
        });
      }}
    />
  );
}

export function SealRoute({
  log,
  onDemoResult,
  ...props
}: Omit<ComponentProps<typeof SealScreen>, 'view' | 'onDemo'> & {
  readonly log: Parameters<typeof sealView>[0];
  readonly onDemoResult: (demo: TamperDemo) => void;
}) {
  return (
    <SealScreen
      {...props}
      view={sealView(log)}
      onDemo={() => {
        onDemoResult(runTamperDemo(log));
      }}
    />
  );
}

export function CheckRoute({
  onResult,
  ...props
}: Omit<ComponentProps<typeof PauseCheck>, 'onCheck'> & {
  readonly onResult: (verdict: PauseVerdict) => void;
}) {
  return (
    <PauseCheck
      {...props}
      onCheck={() => {
        onResult(pauseVerdict(props.ticked));
      }}
    />
  );
}
