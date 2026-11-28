// Hook H10 probe tests (spec h10-task-journal-hook, task 1.1; design.md sections 1, 2, 5, 7).
// Titles follow "h10-task-journal-hook R<x.y>: <behaviour>" (R9.3).
//
// Red phase: scripts/hooks/h10-journal-line.mjs does not exist yet, so every test here fails.
// The module is loaded with a dynamic import inside each test, so the missing file fails only
// these tests and does not crash the suite. The CLI tests run the script with a child `node`
// process (the same pattern as block-env-writes.test.ts). No git, no network.
//
// Interface the probe tests expect from the builder (design.md sections 2 and 5):
//   writeProbeFile(dirOfTmp, text) -> Promise<string>          (path of the probe file)
//   buildProbeReport(input)        -> { fieldNames, text }
//   main(argv, env)                -> Promise<void>
// The CLI tests also expect the journal path to be overridable with env H10_JOURNAL_PATH, so the
// tests can point the script at a temp copy of the journal. That name is a test-side assumption and
// is not in the spec. The builder must honour it or these tests need a new decision.
//
// Field values are never printed by the probe (R8.4). Every value check uses the sentinel below.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, test } from 'vitest';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const SCRIPT = path.join(HERE, 'h10-journal-line.mjs');
// Typed as string so TypeScript does not resolve the missing file at typecheck time.
const MODULE_SPEC: string = './h10-journal-line.mjs';
const HOOK_FILE = path.join(REPO_ROOT, '.kiro', 'hooks', 'h10-task-journal.json');
const SENTINEL = 'SENTINEL-VALUE-7731';
const UNICODE_VALUE = 'నమస్తే 🎃 unicode';

interface ProbeReport {
  fieldNames: string[];
  text: string;
}

interface H10Module {
  writeProbeFile: (dirOfTmp: string, text: string) => Promise<string>;
  buildProbeReport: (input: unknown) => ProbeReport;
  main: (argv: string[], env: NodeJS.ProcessEnv) => Promise<void>;
}

async function loadModule(): Promise<H10Module> {
  return (await import(MODULE_SPEC)) as H10Module;
}

const tmpRoot = fs.realpathSync(os.tmpdir());
const tempDirs: string[] = [];
const probePaths: string[] = [];

function isInside(child: string, parent: string): boolean {
  const rel = path.relative(parent, child);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/** A temp copy of the journal. The real docs/kiro-journal.md is never used. */
function makeTempJournal(): string {
  const dir = fs.mkdtempSync(path.join(tmpRoot, 'h10-test-journal-'));
  tempDirs.push(dir);
  const journal = path.join(dir, 'kiro-journal.md');
  fs.writeFileSync(journal, '# Kiro journal (temp copy)\n', 'utf8');
  return journal;
}

/**
 * Input with edge values: an empty string, an own "__proto__" key, unicode and emoji, a very long
 * string, nested empty arrays and the sentinel value. Built from JSON.parse so that "__proto__" is an
 * own data property, then copied with structuredClone (not a JSON round trip).
 */
function probeInput(): Record<string, unknown> {
  const raw = `{
    "__proto__": { "note": "${SENTINEL}" },
    "specSlug": "",
    "taskTitle": "${UNICODE_VALUE}",
    "nested": [[[]], []],
    "sentinelField": "${SENTINEL}",
    "longText": "${'x'.repeat(5000)}"
  }`;
  return structuredClone(JSON.parse(raw) as Record<string, unknown>);
}

/** Runs the script in probe mode with stdin set to the input. Tracks any probe file it reports. */
function runProbe(input: unknown, journalPath: string) {
  const env: NodeJS.ProcessEnv = { ...process.env, H10_JOURNAL_PATH: journalPath };
  delete env.H10_JOURNAL;
  const result = spawnSync(process.execPath, [SCRIPT, '--probe'], {
    input: JSON.stringify(input),
    encoding: 'utf8',
    env,
    timeout: 15000,
  });
  const stdout = result.stdout;
  const found = stdout
    .split(/\s+/)
    .map((token) => token.replace(/^["'(]+|["'),.;]+$/g, ''))
    .filter((token) => path.isAbsolute(token) && fs.existsSync(token))
    .map((token) => fs.realpathSync(token))
    .filter((real) => isInside(real, tmpRoot));
  probePaths.push(...found);
  return { status: result.status, stdout, stderr: result.stderr, probeFiles: found };
}

afterAll(() => {
  // Remove only files and folders this test file created, all under the temp directory.
  for (const p of probePaths) {
    if (isInside(p, tmpRoot)) fs.rmSync(p, { force: true });
  }
  for (const dir of tempDirs) {
    if (isInside(dir, tmpRoot)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('H10 probe (task 1.1, requirement R8 and R1.2)', () => {
  test('h10-task-journal-hook R8.1: the probe writes under os.tmpdir() and never inside the repo', async () => {
    const mod = await loadModule();
    const dirOfTmp = fs.mkdtempSync(path.join(tmpRoot, 'h10-test-probe-dir-'));
    tempDirs.push(dirOfTmp);
    const text = JSON.stringify(probeInput());

    const written = await mod.writeProbeFile(dirOfTmp, text);
    const realWritten = fs.realpathSync(written);
    probePaths.push(realWritten);
    expect(isInside(realWritten, tmpRoot)).toBe(true);
    expect(isInside(realWritten, REPO_ROOT)).toBe(false);
    expect(fs.readFileSync(realWritten, 'utf8')).toBe(text);

    // The CLI probe run must also write its file under the temp directory, never in the repo.
    const cli = runProbe(probeInput(), makeTempJournal());
    expect(cli.status).toBe(0);
    expect(cli.probeFiles.length).toBeGreaterThan(0);
    for (const p of cli.probeFiles) {
      expect(isInside(p, tmpRoot)).toBe(true);
      expect(isInside(p, REPO_ROOT)).toBe(false);
    }
  });

  test('h10-task-journal-hook R8.2: the probe prints the file path, writes no line and never calls appendJournalLine', () => {
    // appendJournalLine is internal to the module and cannot be spied on from outside. The checks
    // below are the observable proof: the printed path names a real probe file, the temp journal is
    // byte-identical after the run, and stdout holds no dated journal line.
    const journal = makeTempJournal();
    const before = fs.readFileSync(journal, 'utf8');

    const { status, stdout, probeFiles } = runProbe(probeInput(), journal);

    expect(status).toBe(0);
    expect(probeFiles.length).toBeGreaterThan(0);
    expect(stdout).toContain(path.basename(probeFiles[0] as string));
    expect(fs.readFileSync(journal, 'utf8')).toBe(before);
    expect(stdout).not.toMatch(/^- \d{4}-\d{2}-\d{2},/m);
  });

  test('h10-task-journal-hook R8.3: the probe file has mode 0o600 on POSIX and the Windows notice is printed', async () => {
    const mod = await loadModule();
    const dirOfTmp = fs.mkdtempSync(path.join(tmpRoot, 'h10-test-probe-mode-'));
    tempDirs.push(dirOfTmp);
    const written = await mod.writeProbeFile(dirOfTmp, '{}');
    probePaths.push(fs.realpathSync(written));

    const { status, stdout, probeFiles } = runProbe(probeInput(), makeTempJournal());

    expect(status).toBe(0);
    expect(probeFiles.length).toBeGreaterThan(0);
    // The reminder to delete the file is printed on every platform.
    expect(stdout).toMatch(/delete/i);
    if (process.platform === 'win32') {
      // The POSIX mode part is not verified on Windows, so the mode assertions are skipped here.
      // The Windows notice is required on this platform.
      expect(stdout).toMatch(/not restricted/i);
    } else {
      // POSIX only: owner-only permissions on both the direct write and the CLI probe file.
      expect(fs.statSync(written).mode & 0o777).toBe(0o600);
      expect(fs.statSync(probeFiles[0] as string).mode & 0o777).toBe(0o600);
    }
  });

  test('h10-task-journal-hook R8.4: the probe lists every top-level field name and no value', async () => {
    const mod = await loadModule();
    const input = probeInput();
    const fieldNames = Object.keys(input);

    const report = mod.buildProbeReport(input);
    expect(report.fieldNames).toEqual(fieldNames);
    for (const name of fieldNames) {
      expect(report.text).toContain(name);
    }
    expect(report.text).not.toContain(SENTINEL);
    expect(report.text).not.toContain(UNICODE_VALUE);
    expect(report.text).not.toContain('x'.repeat(50));

    // The same rule through the CLI: names are printed, no value is printed.
    const cli = runProbe(input, makeTempJournal());
    expect(cli.status).toBe(0);
    for (const name of fieldNames) {
      expect(cli.stdout).toContain(name);
    }
    expect(cli.stdout).not.toContain(SENTINEL);
    expect(cli.stdout).not.toContain(UNICODE_VALUE);
    expect(cli.stdout).not.toContain('x'.repeat(50));
  });

  test('h10-task-journal-hook R1.2: the command runs the script by a path relative to the project root', () => {
    // Config check. The hook file is created in task 1.3 (after the owner says yes). Until then this
    // test fails, because the file is missing. The probe form adds " --probe" (tasks 1.3 and 7.1).
    const hook = JSON.parse(fs.readFileSync(HOOK_FILE, 'utf8')) as {
      hooks: Array<{ action?: { command?: unknown } }>;
    };
    const commands = hook.hooks
      .map((entry) => entry.action?.command)
      .filter((command): command is string => typeof command === 'string');
    const ours = commands.filter((command) => command.includes('h10-journal-line.mjs'));

    expect(ours.length).toBeGreaterThan(0);
    for (const command of ours) {
      expect(command).toMatch(/^node scripts\/hooks\/h10-journal-line\.mjs( --probe)?$/);
      expect(command).not.toMatch(/[A-Za-z]:[\\/]/);
      expect(command).not.toMatch(/(^|\s)\//);
    }
  });
});
