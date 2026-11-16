import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const include = (dir: string): string[] => [`${dir}/**/*.test.ts`, `${dir}/**/*.test.tsx`];
const networkGuard = fileURLToPath(new URL('./test/network-guard.ts', import.meta.url));

export default defineConfig({
  test: {
    // The default `forks` pool hangs inside the Kiro sandbox on Windows; threads work everywhere.
    pool: 'threads',
    testTimeout: 10_000,
    // ui-kit has no tests yet.
    passWithNoTests: true,
    projects: [
      {
        test: {
          name: 'core',
          root: './packages/core',
          include: include('src'),
          setupFiles: [networkGuard],
        },
      },
      {
        test: {
          name: 'packs',
          root: './packages/packs',
          include: include('src'),
          setupFiles: [networkGuard],
        },
      },
      {
        test: {
          name: 'ui-kit',
          root: './packages/ui-kit',
          include: include('src'),
        },
      },
      {
        test: {
          name: 'web',
          root: './apps/web',
          include: include('src'),
        },
      },
      {
        test: {
          name: 'mcp-pack-validator',
          root: './mcp/pack-validator',
          include: include('src'),
          setupFiles: [networkGuard],
        },
      },
      {
        test: {
          name: 'tooling',
          root: '.',
          include: ['scripts/**/*.test.ts', 'test/**/*.test.ts', 'apps/web/*.test.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage',
      include: ['packages/core/src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/index.ts'],
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
});
