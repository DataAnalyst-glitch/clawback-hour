// Setup command tests (foundation R19.1 to R19.3). A fake spawn is used everywhere:
// these tests never run npm, never download a browser and never touch the network.
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { detectNpmVersion, runSetup, satisfiesEngines, setupStages } from './setup.mjs';

const ENGINES = { node: '>=24 <25', npm: '>=11 <12' };
const GOOD = { node: '24.1.0', npm: '11.2.0' };

interface Options {
  e2e?: boolean;
  failId?: string;
  found?: { node: string; npm: string | null };
}

async function run(options: Options = {}) {
  const lines: string[] = [];
  const spawned: string[][] = [];
  let t = 0;
  const exitCode = await runSetup({
    e2e: options.e2e ?? false,
    engines: ENGINES,
    found: options.found ?? GOOD,
    io: {
      spawn: (stage) => {
        spawned.push([...stage.run]);
        return Promise.resolve(stage.id === options.failId ? 1 : 0);
      },
      log: (line) => {
        lines.push(line);
      },
      now: () => (t += 7),
    },
  });
  return { exitCode, lines, spawned };
}

const stepLines = (lines: readonly string[]): string[] =>
  lines.filter((l) => /^(?:PASS|FAIL) /.test(l));

describe('setup steps', () => {
  test('foundation R19.1: steps run in order: engines check, npm ci, npm run seed:demo', async () => {
    const { exitCode, lines, spawned } = await run();
    expect(exitCode).toBe(0);
    expect(stepLines(lines)).toEqual(['PASS node-version 7', 'PASS install 7', 'PASS seed 7']);
    expect(spawned).toEqual([
      ['npm', 'ci'],
      ['npm', 'run', 'seed:demo'],
    ]);
  });

  test('foundation R19.1: the browser step exists only with --e2e and comes last', async () => {
    const without = await run();
    expect(without.spawned.flat()).not.toContain('playwright');
    expect(setupStages(false).map((s) => s.id)).not.toContain('browser');

    const withE2e = await run({ e2e: true });
    expect(stepLines(withE2e.lines)).toEqual([
      'PASS node-version 7',
      'PASS install 7',
      'PASS seed 7',
      'PASS browser 7',
    ]);
    expect(withE2e.spawned.at(-1)).toEqual(
      expect.arrayContaining(['playwright', 'install', 'chromium']),
    );
  });

  test('foundation R19.1: a full run ends with the two closing lines, in this order', async () => {
    const { lines } = await run();
    expect(lines.slice(-2)).toEqual(['Run the app: npm run dev', 'Check the code: npm run check']);
  });

  test('foundation R19.1: every step prints one PASS or FAIL line with its id and milliseconds', async () => {
    const { lines } = await run({ e2e: true });
    for (const line of stepLines(lines)) {
      expect(line).toMatch(/^(?:PASS|FAIL) (?:node-version|install|seed|browser) \d+$/);
    }
    expect(stepLines(lines)).toHaveLength(4);
  });
});

describe('setup failures', () => {
  test('foundation R19.2: for any failing step the run stops there and names a next action', async () => {
    await fc.assert(
      fc.asyncProperty(fc.boolean(), fc.nat(), async (e2e, n) => {
        const all = setupStages(e2e).map((s) => s.id);
        const external = all.filter((id) => id !== 'node-version');
        const failId = external[n % external.length] ?? '';
        const at = all.indexOf(failId);
        const { exitCode, lines, spawned } = await run({ e2e, failId });

        expect(exitCode).toBe(1);
        expect(stepLines(lines).map((l) => l.split(' ')[1])).toEqual(all.slice(0, at + 1));
        expect(stepLines(lines).at(-1)).toMatch(/^FAIL /);
        expect(spawned).toHaveLength(at); // node-version is not spawned, so `at` spawns ran
        expect(lines.at(-1)).toMatch(/^Next: .+\.$/);
        expect(lines.join('\n')).not.toContain('Run the app');
      }),
      fcConfig(),
    );
  });

  test('foundation R19.1: a wrong Node version fails the first step and nothing is installed', async () => {
    const { exitCode, lines, spawned } = await run({ found: { node: '22.3.0', npm: '11.2.0' } });
    expect(exitCode).toBe(1);
    expect(stepLines(lines)).toEqual(['FAIL node-version 7']);
    expect(spawned).toEqual([]);
    expect(lines.at(-1)).toContain('>=24 <25');
  });

  test('foundation R19.1: a wrong or unknown npm version fails the first step', async () => {
    for (const npm of ['10.9.0', '12.0.0', null]) {
      const { exitCode, lines, spawned } = await run({ found: { node: '24.1.0', npm } });
      expect(exitCode).toBe(1);
      expect(stepLines(lines)).toEqual(['FAIL node-version 7']);
      expect(spawned).toEqual([]);
      expect(lines.at(-1)).toMatch(/^Next: /);
    }
  });

  test('foundation R19.2: running setup twice gives the same lines and the same commands', async () => {
    const first = await run({ e2e: true });
    const second = await run({ e2e: true });
    expect(second).toEqual(first);
  });
});

describe('npm version detection', () => {
  const version = fc
    .tuple(fc.nat(99), fc.nat(99), fc.nat(99))
    .map(([a, b, c]) => `${String(a)}.${String(b)}.${String(c)}`);

  test('foundation R19.1: the user agent text gives the npm version and no command is run', () => {
    fc.assert(
      fc.property(version, (v) => {
        const calls: string[][] = [];
        const got = detectNpmVersion(`npm/${v} node/v24.1.0 win32 x64 workspaces/true`, (run) => {
          calls.push([...run]);
          return '0.0.0\n';
        });
        expect(got).toBe(v);
        expect(calls).toEqual([]);
      }),
      fcConfig(),
    );
  });

  test('foundation R19.1: without a user agent, `npm --version` is run (no shell) and its output is used', () => {
    fc.assert(
      fc.property(
        version,
        fc.constantFrom(undefined, '', 'node/v24.1.0 win32', 'pnpm/9.0.0'),
        (v, agent) => {
          const calls: string[][] = [];
          const got = detectNpmVersion(agent, (run) => {
            calls.push([...run]);
            return `${v}\r\n`;
          });
          expect(got).toBe(v);
          expect(calls).toEqual([['npm', '--version']]);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R19.1: if the fallback fails or prints nonsense, the version is unknown and setup fails', async () => {
    for (const out of [null, '', 'not a version', 'npm ERR!']) {
      const npm = detectNpmVersion(undefined, () => out);
      expect(npm).toBeNull();
      const { exitCode, lines, spawned } = await run({ found: { node: '24.1.0', npm } });
      expect(exitCode).toBe(1);
      expect(stepLines(lines)).toEqual(['FAIL node-version 7']);
      expect(spawned).toEqual([]);
    }
  });

  test('foundation R19.1: a version found by the fallback lets setup pass the engines check', async () => {
    const npm = detectNpmVersion(undefined, () => '11.2.0\n');
    const { exitCode } = await run({ found: { node: '24.1.0', npm } });
    expect(exitCode).toBe(0);
  });
});

describe('setup and secrets', () => {
  test('foundation R19.3: no command and no line mentions a local secret file, and the first line says no keys are needed', async () => {
    const { lines, spawned } = await run({ e2e: true });
    expect(lines[0]).toMatch(/needs no keys/i);
    for (const part of [...lines, ...spawned.flat()]) {
      expect(part.toLowerCase()).not.toContain('.env');
    }
  });

  test('foundation R19.3: the setup source never names a local secret file', () => {
    const source = readFileSync(new URL('./setup.mjs', import.meta.url), 'utf8');
    expect(source).not.toContain('.env');
  });
});

describe('engines check', () => {
  test('foundation R19.1: a version satisfies ">=lo <hi" if and only if its major is in range', () => {
    fc.assert(
      fc.property(
        fc.nat(60),
        fc.nat(60),
        fc.nat(60),
        fc.nat(99),
        fc.nat(99),
        (lo, span, major, minor, patch) => {
          const hi = lo + span + 1;
          const range = `>=${String(lo)} <${String(hi)}`;
          const version = `${String(major)}.${String(minor)}.${String(patch)}`;
          const expected = major >= lo && major < hi;
          expect(satisfiesEngines(version, range)).toBe(expected);
          expect(satisfiesEngines(`v${version}`, range)).toBe(expected);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R19.1: an unreadable version or an unknown range format never passes', () => {
    expect(satisfiesEngines('abc', '>=24 <25')).toBe(false);
    expect(satisfiesEngines('24.0.0', '^24')).toBe(false);
    expect(satisfiesEngines('24.0.0', '')).toBe(false);
  });

  test('foundation R19.1: the engines in package.json use the supported format', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
      engines: { node: string; npm: string };
    };
    expect(satisfiesEngines('24.0.0', pkg.engines.node)).toBe(true);
    expect(satisfiesEngines('25.0.0', pkg.engines.node)).toBe(false);
    expect(satisfiesEngines('11.0.0', pkg.engines.npm)).toBe(true);
    expect(satisfiesEngines('12.0.0', pkg.engines.npm)).toBe(false);
  });
});
