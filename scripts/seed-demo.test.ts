// Demo seed tests (foundation R19.4 to R19.7, property P27). Expectations come from the spec text,
// not from the seed code: the logs are re-checked with core's own parseLog and reduceCase.
import fc from 'fast-check';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { parseLog, reduceCase, validateMachineConfig } from '../packages/core/src/index';
import { fcConfig } from '../test/fc';
import { buildDemoCases, DEFAULT_OUT_DIR, writeDemoCases } from './seed-demo.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

interface DemoFile {
  name: unknown;
  fictional: unknown;
  synthetic: unknown;
  config: unknown;
  log: unknown;
}

function loaded() {
  return buildDemoCases().map((c) => {
    const data = JSON.parse(c.text) as DemoFile;
    const config = validateMachineConfig(data.config);
    const log = parseLog(data.log);
    if (!config.ok || !log.ok) throw new Error(`fixture: ${c.file} does not parse`);
    const state = reduceCase(log.value, config.value);
    if (!state.ok) throw new Error(`fixture: ${c.file} does not reduce`);
    return { file: c.file, data, log: log.value, state: state.value };
  });
}

const SKIP_KEYS = new Set(['hash', 'prevHash']);

/** Every string in a value, except the two hash fields (hex text is not an identifier). */
function leaves(value: unknown, key = ''): string[] {
  if (typeof value === 'string') return SKIP_KEYS.has(key) ? [] : [value];
  if (Array.isArray(value)) return (value as unknown[]).flatMap((v) => leaves(v));
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => leaves(v, k));
  }
  return [];
}

/** Phone, account, card and UPI shapes: nine or more digits in total, or an "@". */
const looksLikeIdentifier = (s: string): boolean =>
  s.replace(/\D/g, '').length >= 9 || s.includes('@');

describe('seed output', () => {
  test('foundation R19.5: two runs give identical bytes', () => {
    const first = buildDemoCases();
    const second = buildDemoCases();
    expect(second).toEqual(first);
    expect(first.length).toBeGreaterThanOrEqual(2);
    for (const c of first) expect(c.text.endsWith('\n')).toBe(true);
  });

  test('foundation R19.5 R19.2: writing twice gives identical files and touches nothing else', () => {
    const root = mkdtempSync(join(tmpdir(), 'clawback-seed-'));
    try {
      const out = join(root, 'cases');
      writeFileSync(join(root, 'keep.txt'), 'local change');
      const names = writeDemoCases(out);
      const first = names.map((n) => readFileSync(join(out, n)));
      const again = writeDemoCases(out);
      const second = names.map((n) => readFileSync(join(out, n)));
      expect(again).toEqual(names);
      expect(second.map((b) => b.toString('hex'))).toEqual(first.map((b) => b.toString('hex')));
      expect(readdirSync(out).sort()).toEqual([...names].sort());
      expect(readdirSync(root).sort()).toEqual(['cases', 'keep.txt']);
      expect(readFileSync(join(root, 'keep.txt'), 'utf8')).toBe('local change');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('foundation R19.4: each file has name, fictional true, synthetic true (D93a), the machine config and a log, and nothing else', () => {
    for (const { file, data } of loaded()) {
      expect(Object.keys(data).sort(), file).toEqual([
        'config',
        'fictional',
        'log',
        'name',
        'synthetic',
      ]);
      expect(data.fictional, file).toBe(true);
      expect(data.synthetic, file).toBe(true);
      expect(typeof data.name, file).toBe('string');
    }
  });

  test('foundation R19.5: every demo log passes parseLog and reduceCase with its own config', () => {
    const cases = loaded();
    expect(cases.length).toBeGreaterThanOrEqual(2);
    for (const c of cases) expect(c.state.eventCount, c.file).toBe(c.log.length);
  });

  test('foundation R19.5: the set has one case that reached BOUND and one still in GOLDEN_HOUR', () => {
    const phases = loaded().map((c) => c.state.phase);
    expect(phases.filter((p) => p === 'BOUND')).toHaveLength(1);
    expect(phases.filter((p) => p === 'GOLDEN_HOUR')).toHaveLength(1);
  });

  test('foundation R19.7: file names are plain .json names and the default folder is demo/cases', () => {
    for (const c of buildDemoCases()) expect(c.file).toMatch(/^[a-z0-9-]+\.json$/);
    expect(DEFAULT_OUT_DIR.replaceAll('\\', '/').endsWith('/demo/cases')).toBe(true);
  });

  test('foundation R19.7: demo/cases/*.json on disk are exactly what the seed writes', () => {
    const dir = join(ROOT, 'demo', 'cases');
    expect(existsSync(dir), 'demo/cases is missing: run npm run seed:demo').toBe(true);
    const expected = buildDemoCases();
    expect(readdirSync(dir).sort()).toEqual(expected.map((c) => c.file).sort());
    for (const c of expected) expect(readFileSync(join(dir, c.file), 'utf8'), c.file).toBe(c.text);
  });
});

describe('demo data is fictional', () => {
  test('foundation R19.6: every confirmed fact value starts with DEMO-', () => {
    let facts = 0;
    for (const c of loaded()) {
      for (const e of c.log) {
        if (e.type !== 'FACT_CONFIRMED') continue;
        facts += 1;
        expect(e.payload.value, c.file).toMatch(/^DEMO-/);
      }
    }
    expect(facts).toBeGreaterThan(0);
  });

  test('foundation R19.6: no phone, account, card or UPI shape appears in any string', () => {
    for (const c of loaded()) {
      for (const s of leaves(c.data)) expect(looksLikeIdentifier(s), `${c.file}: ${s}`).toBe(false);
    }
  });

  test('foundation R19.6: the identifier detector flags long digit runs and "@", and accepts DEMO- values', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[0-9]{9,19}$/),
        fc.stringMatching(/^[a-z]{1,8}$/),
        fc.stringMatching(/^DEMO-[A-Z]{1,12}-[0-9]{1,4}$/),
        (digits, word, demo) => {
          expect(looksLikeIdentifier(digits)).toBe(true);
          expect(looksLikeIdentifier(`${digits.slice(0, 4)} ${digits.slice(4)}`)).toBe(true);
          expect(looksLikeIdentifier(`${word}@${word}`)).toBe(true);
          expect(looksLikeIdentifier(demo)).toBe(false);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R19.6: no bank, payment or brand name appears in the demo files', () => {
    const banned = /\b(?:sbi|hdfc|icici|axis|paytm|phonepe|gpay|google|npci|upi)\b/i;
    for (const c of loaded()) {
      for (const s of leaves(c.data)) expect(banned.test(s), `${c.file}: ${s}`).toBe(false);
    }
  });
});

describe('seed script source', () => {
  const source = readFileSync(new URL('./seed-demo.mjs', import.meta.url), 'utf8');

  test('foundation R19.4: logs are built only with appendEvent from core', () => {
    expect(source.match(/from '\.\.\/packages\/core[^']*'/g)).toEqual([
      "from '../packages/core/src/index'",
    ]);
    expect(source).toMatch(/import \{ appendEvent \} from /);
    expect(source).not.toMatch(/sha256Hex|canonicalJson|hashEvent/);
  });

  test('foundation R19.5: the seed reads no clock and no randomness', () => {
    expect(source).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|randomUUID/);
  });
});

describe('tsx is a development tool only', () => {
  const IMPORTS_TSX = /(?:from|import|require)\s*\(?\s*['"]tsx(?:\/[^'"]*)?['"]/;
  const SOURCE_FILE = /\.(?:ts|tsx|mts|cts|js|mjs|cjs|jsx)$/;

  function sourceDirs(): string[] {
    const dirs = [join(ROOT, 'apps', 'web', 'src')];
    for (const pkg of readdirSync(join(ROOT, 'packages'))) {
      dirs.push(join(ROOT, 'packages', pkg, 'src'));
    }
    return dirs.filter((d) => existsSync(d));
  }

  test('foundation R19.4: nothing under apps/web/src or packages/*/src imports tsx', () => {
    const dirs = sourceDirs();
    expect(dirs.length).toBeGreaterThan(1);
    for (const dir of dirs) {
      for (const rel of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
        if (!SOURCE_FILE.test(rel)) continue;
        const text = readFileSync(join(dir, rel), 'utf8');
        expect(IMPORTS_TSX.test(text), join(dir, rel)).toBe(false);
      }
    }
  });

  test('foundation R19.4: tsx is an exact-pinned root devDependency and no workspace lists it', () => {
    const read = (...parts: string[]) =>
      JSON.parse(readFileSync(join(ROOT, ...parts, 'package.json'), 'utf8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
    const root = read();
    expect(root.devDependencies?.['tsx']).toBe('4.23.15');
    expect(root.dependencies?.['tsx']).toBeUndefined();
    const workspaces = [
      ['apps', 'web'],
      ['mcp', 'pack-validator'],
    ];
    for (const pkg of readdirSync(join(ROOT, 'packages'))) workspaces.push(['packages', pkg]);
    for (const parts of workspaces) {
      if (!existsSync(join(ROOT, ...parts, 'package.json'))) continue;
      const p = read(...parts);
      expect(p.dependencies?.['tsx'], parts.join('/')).toBeUndefined();
      expect(p.devDependencies?.['tsx'], parts.join('/')).toBeUndefined();
    }
  });
});
