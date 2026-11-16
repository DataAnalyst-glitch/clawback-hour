// hero-path R2.4 to R2.6, R2.10: the facts a data-only Preview may show.
// A verified item has a non-empty source.url and no source.status. A secondary source never counts.
// Pure: reads own properties only and never throws on odd input.
import type { ContactType } from '@clawback/packs';

export interface PreviewContact {
  readonly id: string;
  readonly name: string;
  readonly value: string;
  readonly type: ContactType;
  readonly purposeKey: string;
  readonly sourceUrl: string;
  readonly asOf: string;
}

export interface PreviewDeadline {
  readonly id: string;
  readonly messageKey: string;
  readonly rule: unknown;
  readonly effectiveFrom?: string;
  readonly sourceUrl: string;
  readonly asOf: string;
}

export interface PreviewFacts {
  readonly contacts: readonly PreviewContact[];
  readonly deadlines: readonly PreviewDeadline[];
  readonly helpline: PreviewContact | null;
}

type Bag = Readonly<Record<string, unknown>>;

function asBag(value: unknown): Bag | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Bag)
    : null;
}

function own(bag: Bag, key: string): unknown {
  return Object.hasOwn(bag, key) ? bag[key] : undefined;
}

function str(bag: Bag, key: string): string | undefined {
  const value = own(bag, key);
  return typeof value === 'string' ? value : undefined;
}

function entries(root: Bag, key: string): readonly Bag[] {
  const list = own(root, key);
  if (!Array.isArray(list)) return [];
  return (list as readonly unknown[]).flatMap((item) => {
    const bag = asBag(item);
    return bag === null ? [] : [bag];
  });
}

interface Verified {
  readonly sourceUrl: string;
  readonly asOf: string;
}

function verified(item: Bag): Verified | null {
  const source = asBag(own(item, 'source'));
  if (source === null) return null;
  const url = str(source, 'url');
  const asOf = str(source, 'asOf');
  if (url === undefined || url === '' || asOf === undefined) return null;
  if (own(source, 'status') !== undefined) return null;
  return { sourceUrl: url, asOf };
}

function contactType(value: string | undefined): ContactType | null {
  return value === 'phone' || value === 'url' || value === 'instruction' ? value : null;
}

function toContact(item: Bag): PreviewContact | null {
  const proof = verified(item);
  const id = str(item, 'id');
  const name = str(item, 'name');
  const value = str(item, 'value');
  const purposeKey = str(item, 'purposeKey');
  const type = contactType(str(item, 'type'));
  if (
    proof === null ||
    id === undefined ||
    name === undefined ||
    value === undefined ||
    purposeKey === undefined ||
    type === null
  ) {
    return null;
  }
  return { id, name, value, type, purposeKey, ...proof };
}

function toDeadline(item: Bag): PreviewDeadline | null {
  const proof = verified(item);
  const id = str(item, 'id');
  const messageKey = str(item, 'messageKey');
  if (proof === null || id === undefined || messageKey === undefined) return null;
  const effectiveFrom = str(item, 'effectiveFrom');
  return {
    id,
    messageKey,
    rule: own(item, 'rule'),
    ...(effectiveFrom === undefined ? {} : { effectiveFrom }),
    ...proof,
  };
}

export function previewFacts(pack: unknown): PreviewFacts {
  const root = asBag(pack);
  if (root === null) return { contacts: [], deadlines: [], helpline: null };
  const contacts = entries(root, 'contacts').flatMap((item) => {
    const c = toContact(item);
    return c === null ? [] : [c];
  });
  const deadlines = entries(root, 'deadlines').flatMap((item) => {
    const d = toDeadline(item);
    return d === null ? [] : [d];
  });
  const meta = asBag(own(root, 'meta'));
  const named = meta === null ? undefined : str(meta, 'helplineContact');
  const helpline =
    named === undefined
      ? null
      : (contacts.find((c) => c.id === named && c.type === 'phone') ?? null);
  return { contacts, deadlines, helpline };
}
