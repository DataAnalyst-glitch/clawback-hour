// inclusive-ui R4.2, R4.3, R4.7 (task 5.1): the official online reporting page of a pack. Pure: no network.
// The first step (in step order) that points to a web contact decides. Else the first web contact of the pack.
// Else null, and the screen shows no report-online link.
// Only a verified source counts: a non-empty source.url and no source.status (the rule previewFacts uses).
import type { Pack, PackContact, Source } from '@clawback/packs';

export interface ReportOnline {
  readonly name: string;
  readonly url: string;
  readonly sourceUrl: string;
  readonly asOf: string;
}

function isVerified(source: Source): boolean {
  return source.url !== undefined && source.url !== '' && source.status === undefined;
}

export function reportOnline(pack: Pack): ReportOnline | null {
  const webContacts = pack.contacts.filter(
    (contact) => contact.type === 'url' && isVerified(contact.source),
  );
  let chosen: PackContact | undefined;
  for (const step of pack.steps) {
    if (step.contactRef === undefined) continue;
    const ref = step.contactRef;
    chosen = webContacts.find((contact) => contact.id === ref);
    if (chosen !== undefined) break;
  }
  chosen ??= webContacts[0];
  if (chosen === undefined) return null;
  const sourceUrl = chosen.source.url;
  if (sourceUrl === undefined) return null;
  return {
    name: chosen.name,
    url: chosen.value,
    sourceUrl,
    asOf: chosen.source.asOf,
  };
}
