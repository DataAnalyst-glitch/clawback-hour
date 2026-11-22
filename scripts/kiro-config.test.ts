// Machine check of the Kiro config files and the workflow recipe (T-128, D104, D112, D114).
// It reads files only. Title slug: no spec owns this check, so the hygiene gate (GATE-TITLE) is met
// with the existing slug "foundation"; the choice is recorded in docs/DECISIONS.md.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { settingsBlockedBySandbox } from './list-files.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RECIPE = '.kiro/workflows/clawback-feature-pipeline.md';
const ROLES = [
  'web-weaver',
  'pumpkin-smith',
  'night-watch',
  'count-architect',
  'grim-judge',
  'ghost-scribe',
] as const;

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), 'utf8');
}

function jsonFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir))
    .filter((name) => name.endsWith('.json'))
    .map((name) => `${dir}/${name}`);
}

function expectJsonParses(dir: string): void {
  const files = jsonFiles(dir);
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    expect(() => JSON.parse(read(file)) as unknown, file).not.toThrow();
  }
}

// The Kiro sandbox on Windows denies reading .kiro/settings. Same rule as hygiene: skip only when
// CLAWBACK_HYGIENE_NO_GIT is "1" and the read fails with EPERM or EACCES. CI checks it in full.
const SETTINGS_BLOCKED = settingsBlockedBySandbox();
if (SETTINGS_BLOCKED) console.log('skipped: sandbox blocks .kiro/settings');

/** Backticked tokens that look like a repo path: no spaces, no placeholders, no globs, at least one slash. */
function repoPaths(text: string): string[] {
  const token = /^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]*)+$/;
  const found = new Set<string>();
  for (const match of text.matchAll(/`([^`\n]+)`/g)) {
    const value = match[1] ?? '';
    if (token.test(value)) found.add(value);
  }
  return [...found];
}

describe('kiro config', () => {
  test.each(['.kiro/agents', '.kiro/hooks'])(
    'foundation R1.5: every JSON file in %s parses',
    (dir) => {
      expectJsonParses(dir);
    },
  );

  test.skipIf(SETTINGS_BLOCKED)('foundation R1.5: every JSON file in .kiro/settings parses', () => {
    expectJsonParses('.kiro/settings');
  });

  test('foundation R1.5: the recipe lists the roles in the agreed order', () => {
    const steps = [...read(RECIPE).matchAll(/^### Step \d+\. ([a-z-]+) /gm)].map((m) => m[1] ?? '');
    expect(steps).toEqual([...ROLES]);
  });

  test.each([...ROLES])('foundation R1.5: role %s has an agent file with the same name', (role) => {
    const file = `.kiro/agents/${role}.json`;
    expect(existsSync(join(ROOT, file)), file).toBe(true);
    const agent = JSON.parse(read(file)) as { name?: unknown };
    expect(agent.name).toBe(role);
  });

  test('foundation R1.5: every repo path the recipe names in backticks exists', () => {
    const paths = repoPaths(read(RECIPE));
    expect(paths.length).toBeGreaterThan(5);
    const missing = paths.filter((p) => !existsSync(join(ROOT, p)));
    expect(missing).toEqual([]);
  });

  test('foundation R1.5: the recipe states the D112 review timing', () => {
    const text = read(RECIPE);
    expect(text).toContain('D112');
    expect(text).toContain('after the 22 Nov integration');
  });

  test('foundation R1.5: the recipe status line says it is validated by this test', () => {
    const first = read(RECIPE).split('\n')[0] ?? '';
    expect(first).toContain('validated by scripts/kiro-config.test.ts in npm run check');
    expect(first).not.toContain('NOT machine-validated');
  });

  test.skipIf(SETTINGS_BLOCKED)(
    'foundation R1.5: mcp.json registers clawback-pack-validator with a server file that exists',
    () => {
      const config = JSON.parse(read('.kiro/settings/mcp.json')) as {
        mcpServers?: Record<
          string,
          { command?: string; args?: string[]; disabled?: boolean; autoApprove?: string[] }
        >;
      };
      const server = config.mcpServers?.['clawback-pack-validator'];
      expect(server).toBeDefined();
      expect(server?.command).toBe('node');
      expect(server?.disabled).toBe(false);
      const script = (server?.args ?? []).find((a) => a.endsWith('.ts'));
      expect(script).toBeDefined();
      expect(existsSync(join(ROOT, script ?? 'missing'))).toBe(true);
      expect(server?.autoApprove).toEqual(['lint_copy', 'validate_pack', 'check_deadlines']);
    },
  );
});
