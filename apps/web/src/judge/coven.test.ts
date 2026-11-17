// judge-board R5.2, R5.3, R5.4, R5.5: the Coven list and the "How Kiro built this" paths. The reference is the
// repo on disk: agent files, drawings and paths must exist. Ids follow docs/COVEN.md.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { settingsBlockedBySandbox } from '../../../../scripts/list-files.mjs';
import { COVEN, KIRO_FACTS } from './coven';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SETTINGS_BLOCKED = settingsBlockedBySandbox();

const IDS: readonly string[] = [
  'pumpkin-smith',
  'web-weaver',
  'night-watch',
  'count-architect',
  'grim-judge',
  'crystal-ball',
  'night-janitor',
  'ghost-scribe',
];

const FACT_PATHS: readonly string[] = [
  '.kiro/specs/',
  '.kiro/steering/',
  '.kiro/hooks/',
  '.kiro/agents/',
  'mcp/pack-validator',
  '.kiro/settings/mcp.json',
  '.kiro/workflows/clawback-feature-pipeline.md',
];
const FACT_KEYS: readonly string[] = [
  'specs',
  'steering',
  'hooks',
  'agents',
  'mcp',
  'mcpConfig',
  'workflow',
];

test('judge-board R5.2: the Coven lists the eight agents of docs/COVEN.md, in order', () => {
  expect(COVEN.map((a) => a.id)).toEqual(IDS);
});

test('judge-board R5.2: the ids are unique', () => {
  expect(new Set(COVEN.map((a) => a.id)).size).toBe(COVEN.length);
});

test('judge-board R5.2: each name is the id with a capital first letter', () => {
  for (const agent of COVEN) {
    const id = agent.id;
    expect(agent.name, id).toBe(`${id.charAt(0).toUpperCase()}${id.slice(1)}`);
  }
});

test('judge-board R5.2: each role key is judge.coven.role.<id>', () => {
  for (const agent of COVEN) expect(agent.roleKey).toBe(`judge.coven.role.${agent.id}`);
});

test('judge-board R5.3: each agent has a non-empty picture', () => {
  for (const agent of COVEN) {
    expect(typeof agent.picture, agent.id).toBe('string');
    expect(agent.picture.length, agent.id).toBeGreaterThan(0);
  }
});

test('judge-board R5.3: each agent has its drawing in docs/brand/coven', () => {
  for (const agent of COVEN) {
    expect(existsSync(join(ROOT, 'docs', 'brand', 'coven', `${agent.id}.svg`)), agent.id).toBe(
      true,
    );
  }
});

test('judge-board R5.2: each agent has a config file in .kiro/agents', () => {
  for (const agent of COVEN) {
    expect(existsSync(join(ROOT, '.kiro', 'agents', `${agent.id}.json`)), agent.id).toBe(true);
  }
});

test('judge-board R5.5: no agent name holds a digit', () => {
  for (const agent of COVEN) expect(agent.name, agent.id).not.toMatch(/\p{Nd}/u);
});

test('judge-board R5.4: the repo path list holds the seven paths, in order', () => {
  expect(KIRO_FACTS.map((f) => f.path)).toEqual(FACT_PATHS);
});

test('judge-board R5.4: each path label key is judge.coven.how.<name>', () => {
  expect(KIRO_FACTS.map((f) => f.labelKey)).toEqual(FACT_KEYS.map((k) => `judge.coven.how.${k}`));
});

test('judge-board R5.4: every listed path exists in the repo', () => {
  for (const fact of KIRO_FACTS) {
    // Same rule as hygiene: only paths under .kiro/settings, only when the sandbox blocks reading it.
    if (SETTINGS_BLOCKED && fact.path.startsWith('.kiro/settings/')) {
      console.log(`skipped: sandbox blocks .kiro/settings (${fact.path})`);
      continue;
    }
    expect(existsSync(join(ROOT, ...fact.path.split('/'))), fact.path).toBe(true);
  }
});
