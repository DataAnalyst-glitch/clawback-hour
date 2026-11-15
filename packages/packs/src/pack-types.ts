// Pack and field types (country-packs design, "Pack schema", schemaVersion 1).

export type Locale = 'en' | 'te' | 'hi';
export type CountryCode = 'IN' | 'US' | 'GB';

/** `url` is required unless `status` marks a source that is not found yet. */
export interface Source {
  readonly url?: string;
  readonly asOf: string;
  readonly status?: 'needs-official-url';
}

/** Industry-body link shown beside an official source. Never counts as the source. */
export interface SecondarySource {
  readonly url: string;
  readonly asOf: string;
  readonly label: 'industry-body';
}

export interface PackMeta {
  readonly schemaVersion: 1;
  readonly country: CountryCode;
  readonly version: string;
  readonly status: 'ready' | 'draft';
  readonly lastVerified: string;
  readonly locales: readonly Locale[];
  /** Required when status is 'ready'; may be absent only when status is 'draft'. */
  readonly helplineContact?: string;
  readonly utcOffsetMinutes: number;
  readonly note?: string;
}

export interface PackStep {
  readonly id: string;
  readonly titleKey: string;
  readonly critical: boolean;
  readonly requires: readonly string[];
  readonly contactRef?: string;
  readonly source: Source;
  readonly secondary?: readonly SecondarySource[];
}

export type ContactType = 'phone' | 'url' | 'instruction';

export interface PackContact {
  readonly id: string;
  readonly name: string;
  readonly value: string;
  readonly type: ContactType;
  readonly purposeKey: string;
  readonly source: Source;
  readonly secondary?: readonly SecondarySource[];
}

export type PackDeadlineRule =
  { readonly workingDays: number } | { readonly months: number } | 'asap';

export type DeadlineAnchor = 'incident' | 'bank-notice' | 'claim';

export interface PackDeadline {
  readonly id: string;
  readonly rule: PackDeadlineRule;
  readonly anchor: DeadlineAnchor;
  readonly messageKey: string;
  readonly effectiveFrom?: string;
  readonly source: Source;
  readonly secondary?: readonly SecondarySource[];
}

export interface PackHolidays {
  readonly dates: readonly string[];
  readonly source?: Source;
}

export interface PackRefFormat {
  readonly mode: string;
  readonly label: string;
  readonly pattern: string;
  readonly minLen: number;
  readonly maxLen: number;
}

export interface PackScamScript {
  readonly id: string;
  readonly redFlags: Readonly<Partial<Record<Locale, readonly string[]>>>;
  readonly factCardKey: string;
  readonly source: Source;
  readonly secondary?: readonly SecondarySource[];
}

export interface PackPacketField {
  readonly portalField: string;
  readonly caseField: string;
}

export interface Pack {
  readonly meta: PackMeta;
  readonly steps: readonly PackStep[];
  readonly contacts: readonly PackContact[];
  readonly deadlines: readonly PackDeadline[];
  readonly holidays: PackHolidays;
  readonly refFormats: readonly PackRefFormat[];
  readonly scamScripts: readonly PackScamScript[];
  readonly packetFields: readonly PackPacketField[];
  readonly packetFieldsSource: Source;
  readonly messages: Readonly<Partial<Record<Locale, Readonly<Record<string, string>>>>>;
}

/** A build-time pack problem. Never holds a value from the pack. */
export interface PackIssue {
  readonly code: 'GATE-PACK';
  readonly rule: string;
  readonly path: string;
}

export interface ContactView {
  readonly id: string;
  readonly name: string;
  readonly value: string;
  readonly purpose: string;
  readonly source: Source;
  readonly secondary: readonly SecondarySource[];
  readonly type: ContactType;
}

export interface DeadlineView {
  readonly id: string;
  readonly message: string;
  readonly rule: PackDeadlineRule;
  readonly anchor: DeadlineAnchor;
  readonly source: Source;
  readonly secondary: readonly SecondarySource[];
  readonly checkWithBank: true;
}
