// Demo seed (foundation R19.4 to R19.7, D58, D91a). Writes fictional demo cases to demo/cases/*.json.
//
// Run it with:  node --import tsx scripts/seed-demo.mjs   (this is `npm run seed:demo`)
// Why tsx: @clawback/core is TypeScript with extensionless imports and has no build step and no
// "main", so plain node cannot load it. tsx is a dev-only tool that lets this one process load the
// TypeScript source. For the same reason the import below points at the source file. Nothing in
// the app imports tsx.
//
// The output is deterministic: fixed ids, fixed times, no clock and no randomness.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { appendEvent } from '../packages/core/src/index';

/** @typedef {import('../packages/core/src/index').EventDraft} EventDraft */
/** @typedef {import('../packages/core/src/index').CaseLog} CaseLog */
/** @typedef {import('../packages/core/src/index').MachineConfig} MachineConfig */
/** @typedef {{ minutes: number, draft: EventDraft }} Row */

export const DEFAULT_OUT_DIR = fileURLToPath(new URL('../demo/cases', import.meta.url));

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** 2026-11-13T00:00:00Z in milliseconds. Every demo time is this plus a fixed offset. */
const BASE = 1_794_528_000_000;

/** A clearly fake config: the helpline is not a real number. Its `sourceUrl` is the example.org placeholder, not an official source. */
/** @type {MachineConfig} */
const DEMO_CONFIG = {
  steps: [
    { id: 'call-helpline', critical: true, requires: [] },
    { id: 'tell-bank', critical: true, requires: ['call-helpline'] },
    { id: 'keep-reference', critical: false, requires: ['call-helpline'] },
  ],
  helpline: {
    label: 'Demo helpline',
    number: '0000',
    sourceUrl: 'https://example.org/demo',
    asOf: '2026-11-13',
  },
};

/** Both critical steps are done, so this case reaches BOUND. */
/** @type {readonly Row[]} */
const HERO = [
  {
    minutes: 0,
    draft: {
      id: 'hero-01',
      type: 'CASE_OPENED',
      payload: { country: 'IN', packVersion: 'demo-1' },
    },
  },
  {
    minutes: 1,
    draft: {
      id: 'hero-02',
      type: 'FACT_CONFIRMED',
      payload: { key: 'incident_date', value: 'DEMO-DATE-0001' },
    },
  },
  {
    minutes: 2,
    draft: {
      id: 'hero-03',
      type: 'FACT_CONFIRMED',
      payload: { key: 'amount_range', value: 'DEMO-RANGE-1' },
    },
  },
  {
    minutes: 5,
    draft: { id: 'hero-04', type: 'STEP_COMPLETED', payload: { stepId: 'call-helpline' } },
  },
  {
    minutes: 8,
    draft: {
      id: 'hero-05',
      type: 'FACT_CONFIRMED',
      payload: { key: 'ack_ref', value: 'DEMO-ACK-0001' },
    },
  },
  {
    minutes: 15,
    draft: { id: 'hero-06', type: 'STEP_COMPLETED', payload: { stepId: 'tell-bank' } },
  },
  {
    minutes: 16,
    draft: {
      id: 'hero-07',
      type: 'FACT_CONFIRMED',
      payload: { key: 'bank_ref', value: 'DEMO-BANK-0001' },
    },
  },
  {
    minutes: 17,
    draft: {
      id: 'hero-08',
      type: 'DEADLINE_SET',
      payload: { deadlineId: 'bank-followup', dueAt: BASE + 3 * DAY },
    },
  },
  {
    minutes: 20,
    draft: { id: 'hero-09', type: 'STEP_COMPLETED', payload: { stepId: 'keep-reference' } },
  },
];

/** Only the first critical step is done, so this case is still in GOLDEN_HOUR. */
/** @type {readonly Row[]} */
const JUST_OPENED = [
  {
    minutes: 0,
    draft: {
      id: 'open-01',
      type: 'CASE_OPENED',
      payload: { country: 'IN', packVersion: 'demo-1' },
    },
  },
  {
    minutes: 1,
    draft: {
      id: 'open-02',
      type: 'FACT_CONFIRMED',
      payload: { key: 'incident_date', value: 'DEMO-DATE-0002' },
    },
  },
  {
    minutes: 4,
    draft: { id: 'open-03', type: 'STEP_COMPLETED', payload: { stepId: 'call-helpline' } },
  },
];

const CASES = [
  { file: 'hero-golden-hour.json', name: 'DEMO hero case: golden hour steps done', rows: HERO },
  { file: 'just-opened.json', name: 'DEMO case: just opened', rows: JUST_OPENED },
];

/**
 * @param {readonly Row[]} rows
 * @returns {CaseLog}
 */
function buildLog(rows) {
  /** @type {CaseLog} */
  let log = [];
  rows.forEach((row, i) => {
    const next = appendEvent(log, row.draft, BASE + row.minutes * MINUTE);
    if (!next.ok) throw new Error(`SEED-INVALID ${next.error.code} at event ${String(i)}`);
    log = next.value;
  });
  return log;
}

/**
 * The demo files as text. Pure: the same bytes every time.
 * @returns {{ file: string, text: string }[]}
 */
export function buildDemoCases() {
  return CASES.map(({ file, name, rows }) => ({
    file,
    text: `${JSON.stringify({ name, fictional: true, synthetic: true, config: DEMO_CONFIG, log: buildLog(rows) }, null, 2)}\n`,
  }));
}

/**
 * Writes the demo files into `dir` (created if needed) and touches nothing else.
 * @param {string} dir
 * @returns {string[]} the file names written
 */
export function writeDemoCases(dir) {
  mkdirSync(dir, { recursive: true });
  const cases = buildDemoCases();
  for (const c of cases) writeFileSync(join(dir, c.file), c.text, 'utf8');
  return cases.map((c) => c.file);
}

if (
  process.argv[1] !== undefined &&
  (import.meta.url.split('?')[0] ?? '') === pathToFileURL(process.argv[1]).href
) {
  const files = writeDemoCases(DEFAULT_OUT_DIR);
  process.stdout.write(`seed:demo wrote ${String(files.length)} files to demo/cases\n`);
}
