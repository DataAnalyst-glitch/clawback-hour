import { err, ok, type Result } from '@clawback/core';
import type { Pack, PackIssue } from './pack-types';
import { validateMeta } from './validate-meta';
import { validateItemSources, validateSource, isRecord, issue, own } from './validate-source';
import {
  validateContacts,
  validateDeadlines,
  validateHolidays,
  validateSteps,
} from './validate-steps';
import {
  scanForDigitRuns,
  validateMessages,
  validatePacketFields,
  validateRefFormats,
  validateScamScripts,
} from './validate-text';

export interface ValidatePackOptions {
  readonly mode?: 'build' | 'release';
  /** Milliseconds since the epoch. Used by release mode for the 90-day freshness check. */
  readonly now?: number;
}

const TOP_KEYS: readonly string[] = [
  'meta',
  'steps',
  'contacts',
  'deadlines',
  'holidays',
  'refFormats',
  'scamScripts',
  'packetFields',
  'packetFieldsSource',
  'messages',
];
const MAX_ISSUES = 200;

/** PACK-SRC-1, PACK-SRC-2 and PACK-SRC-4 for each scam script (the section reports PACK-SCAM-1 only). */
function scamScriptSourceIssues(
  input: Readonly<Record<string, unknown>>,
  mode: 'build' | 'release',
): PackIssue[] {
  const scripts = own(input, 'scamScripts');
  if (!Array.isArray(scripts)) return [];
  const out: PackIssue[] = [];
  scripts.forEach((s: unknown, i: number) => {
    if (!isRecord(s)) return;
    out.push(
      ...validateItemSources(
        { source: own(s, 'source'), secondary: own(s, 'secondary') },
        `scamScripts[${String(i)}]`,
        { mode },
      ),
    );
  });
  return out;
}

/**
 * PACK-SRC-2 for `packetFieldsSource` in release mode (R10.2). Shape problems are already reported
 * as PACK-PKT-1 by validatePacketFields, so only the release-only rule is added here.
 */
function packetSourceReleaseIssues(
  input: Readonly<Record<string, unknown>>,
  mode: 'build' | 'release',
): readonly PackIssue[] {
  if (mode !== 'release') return [];
  const r = validateSource(own(input, 'packetFieldsSource'), 'packetFieldsSource', { mode });
  return r.ok ? [] : r.error.filter((i) => i.rule === 'PACK-SRC-2');
}

export function validatePack(
  input: unknown,
  opts?: ValidatePackOptions,
): Result<Pack, readonly PackIssue[]> {
  if (!isRecord(input)) return err([issue('PACK-SHAPE-1', '')]);
  const mode = opts?.mode ?? 'build';
  const sectionOpts = { mode } as const;
  const metaOpts =
    mode === 'release' && opts?.now !== undefined ? { mode, now: opts.now } : sectionOpts;

  const issues: PackIssue[] = [];
  if (Object.keys(input).some((k) => !TOP_KEYS.includes(k))) issues.push(issue('PACK-SHAPE-1', ''));
  issues.push(
    ...validateMeta(own(input, 'meta'), input, metaOpts),
    ...validateSteps(input, sectionOpts),
    ...validateContacts(input, sectionOpts),
    ...validateDeadlines(input, sectionOpts),
    ...validateHolidays(input, sectionOpts),
    ...validateRefFormats(own(input, 'refFormats')),
    ...validateMessages(input),
    ...validateScamScripts(input),
    ...scamScriptSourceIssues(input, mode),
    ...validatePacketFields(input),
    ...packetSourceReleaseIssues(input, mode),
    ...scanForDigitRuns(input),
  );
  if (issues.length > 0) return err(issues.slice(0, MAX_ISSUES));
  return ok(input as unknown as Pack);
}
