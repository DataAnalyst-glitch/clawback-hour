import { dayNumber, err, ok, parseIsoDate, type Result } from '@clawback/core';
import {
  isPackStale,
  validatePack,
  type CountryCode,
  type Pack,
  type PackIssue,
  type Source,
} from '@clawback/packs';
import { findBannedPhrases } from './lint-copy';

export const MAX_PACK_JSON_CHARS = 200_000;
export const MAX_COPY_CHARS = 20_000;
const STALE_DAYS = 90;
const DAY_MS = 86_400_000;

export interface ToolContent {
  readonly type: 'text';
  readonly text: string;
}

export interface ToolResult {
  readonly content: readonly ToolContent[];
  readonly isError: boolean;
}

export interface ToolContext {
  /** Loads and build-validates one bundled pack. The server passes `getPack` from @clawback/packs. */
  readonly loadPack: (country: CountryCode) => Result<Pack, readonly PackIssue[]>;
}

export interface ToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
  readonly annotations: { readonly readOnlyHint: true };
}

type Args = Readonly<Record<string, unknown>>;

const COUNTRY_SCHEMA = { type: 'string', enum: ['IN', 'GB', 'US'] } as const;

export const TOOL_DEFINITIONS: readonly ToolDefinition[] = [
  {
    name: 'validate_pack',
    description:
      'Run the Clawback Hour pack validator (build mode) on a bundled country pack or on pack JSON text. Returns the issue list (code, rule, path, message) and a PASS or FAIL line. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        country: COUNTRY_SCHEMA,
        packJson: { type: 'string', maxLength: MAX_PACK_JSON_CHARS },
      },
      oneOf: [{ required: ['country'] }, { required: ['packJson'] }],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'lint_copy',
    description:
      'Find banned over-claims (for example "guaranteed" or "risk-free") in user-facing copy. Returns each phrase with its index. Read-only.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string', maxLength: MAX_COPY_CHARS } },
      required: ['text'],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'check_deadlines',
    description:
      'List every deadline, critical step and critical contact source in a bundled pack with its asOf date, and say whether it is older than 90 days on the given day. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        country: COUNTRY_SCHEMA,
        today: { type: 'string', description: 'YYYY-MM-DD, given by the caller' },
      },
      required: ['country', 'today'],
    },
    annotations: { readOnlyHint: true },
  },
];

/** Reads an own property only, so `__proto__` and `constructor` are never picked up. */
export function own(obj: Args, key: string): unknown {
  return Object.hasOwn(obj, key) ? obj[key] : undefined;
}

function textResult(lines: readonly string[], isError: boolean): ToolResult {
  return { content: [{ type: 'text', text: lines.join('\n') }], isError };
}

function asCountry(value: unknown): CountryCode | null {
  return value === 'IN' || value === 'GB' || value === 'US' ? value : null;
}

// ---- validate_pack ----

const UNSAFE_PATH_CHARS = /[^A-Za-z0-9_.[\]-]/g;

/** Pack paths are structural, but a key from pasted JSON could be odd, so keep a safe subset. */
function safeToken(value: string): string {
  return value.slice(0, 120).replace(UNSAFE_PATH_CHARS, '?');
}

function issueLine(issue: PackIssue): string {
  const rule = safeToken(issue.rule);
  const path = issue.path === '' ? '(pack root)' : safeToken(issue.path);
  return `- code=${safeToken(issue.code)} rule=${rule} path=${path} message=Pack rule ${rule} failed at ${path}.`;
}

function validationResult(outcome: Result<Pack, readonly PackIssue[]>): ToolResult {
  const issues = outcome.ok ? [] : outcome.error;
  return textResult(
    [
      outcome.ok ? 'validate_pack: PASS' : 'validate_pack: FAIL',
      `Issues: ${String(issues.length)}`,
      ...issues.map(issueLine),
      'Build-mode checks only. The release checks (official URLs, 90-day freshness) run separately.',
    ],
    false,
  );
}

function parseJson(text: string): Result<unknown, 'E-PACK-JSON'> {
  try {
    const value: unknown = JSON.parse(text);
    return ok(value);
  } catch {
    return err('E-PACK-JSON');
  }
}

function runValidatePack(args: Args, ctx: ToolContext): ToolResult | null {
  const country = own(args, 'country');
  const packJson = own(args, 'packJson');
  if (country !== undefined && packJson !== undefined) return null;
  if (country !== undefined) {
    const code = asCountry(country);
    return code === null ? null : validationResult(ctx.loadPack(code));
  }
  if (typeof packJson !== 'string' || packJson.length > MAX_PACK_JSON_CHARS) return null;
  const parsed = parseJson(packJson);
  if (!parsed.ok) {
    return textResult(
      [
        `validate_pack: ${parsed.error}. The text is not valid JSON.`,
        'Check the file for a missing comma or bracket, then try again.',
      ],
      true,
    );
  }
  return validationResult(validatePack(parsed.value, { mode: 'build' }));
}

// ---- lint_copy ----

function runLintCopy(args: Args): ToolResult | null {
  const text = own(args, 'text');
  if (typeof text !== 'string' || text.length > MAX_COPY_CHARS) return null;
  const hits = findBannedPhrases(text);
  if (hits.length === 0) {
    return textResult(
      [
        'lint_copy: PASS',
        'No banned over-claim found. That does not mean the copy is approved. A person still reviews tone.',
      ],
      false,
    );
  }
  return textResult(
    [
      'lint_copy: FAIL',
      `Found: ${String(hits.length)}`,
      ...hits.map((h) => `- "${h.phrase}" at index ${String(h.index)}`),
      'Reword these phrases. We never promise recovery.',
    ],
    false,
  );
}

// ---- check_deadlines ----

function sourceLine(
  kind: string,
  id: string,
  source: Source,
  nowMs: number,
  today: number,
): string {
  const parsed = parseIsoDate(source.asOf);
  if (!parsed.ok) return `${kind} ${id}: asOf unreadable, STALE`;
  const age = today - dayNumber(parsed.value);
  const state = isPackStale(source.asOf, nowMs, STALE_DAYS) ? 'STALE' : 'fresh';
  return `${kind} ${id}: asOf ${source.asOf}, ${String(age)} days old, ${state}`;
}

function criticalContactIds(pack: Pack): ReadonlySet<string> {
  const ids = new Set<string>();
  if (pack.meta.helplineContact !== undefined) ids.add(pack.meta.helplineContact);
  for (const step of pack.steps) {
    if (step.critical && step.contactRef !== undefined) ids.add(step.contactRef);
  }
  return ids;
}

function runCheckDeadlines(args: Args, ctx: ToolContext): ToolResult | null {
  const country = asCountry(own(args, 'country'));
  const todayText = own(args, 'today');
  if (country === null || typeof todayText !== 'string') return null;
  const todayDate = parseIsoDate(todayText);
  if (!todayDate.ok) return null;
  const loaded = ctx.loadPack(country);
  if (!loaded.ok) {
    return textResult(
      [
        `check_deadlines: E-PACK-INVALID. The ${country} pack failed validation.`,
        'Run validate_pack and fix the issues first.',
      ],
      true,
    );
  }
  const pack = loaded.value;
  const today = dayNumber(todayDate.value);
  const nowMs = today * DAY_MS;
  const wanted = criticalContactIds(pack);
  const lines = [
    sourceLine('meta', 'lastVerified', { asOf: pack.meta.lastVerified }, nowMs, today),
    ...pack.deadlines.map((d) => sourceLine('deadline', d.id, d.source, nowMs, today)),
    ...pack.steps
      .filter((s) => s.critical)
      .map((s) => sourceLine('step', s.id, s.source, nowMs, today)),
    ...pack.contacts
      .filter((c) => wanted.has(c.id))
      .map((c) => sourceLine('contact', c.id, c.source, nowMs, today)),
  ];
  const stale = lines.filter((l) => l.endsWith('STALE')).length;
  return textResult(
    [
      `check_deadlines: ${country} as of ${todayText}`,
      ...lines,
      `Summary: ${String(stale)} of ${String(lines.length)} sources older than ${String(STALE_DAYS)} days.`,
    ],
    false,
  );
}

/** Runs one tool. Returns null when the tool name is unknown or the arguments are invalid (-32602). */
export function runTool(name: string, args: Args, ctx: ToolContext): ToolResult | null {
  switch (name) {
    case 'validate_pack':
      return runValidatePack(args, ctx);
    case 'lint_copy':
      return runLintCopy(args);
    case 'check_deadlines':
      return runCheckDeadlines(args, ctx);
    default:
      return null;
  }
}
