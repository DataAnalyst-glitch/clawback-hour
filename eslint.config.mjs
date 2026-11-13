// ESLint flat config (foundation R3.1 to R3.6).
import js from '@eslint/js';
import globals from 'globals';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const CORE_ALLOWED_IMPORTS = ['@noble/hashes/sha2.js', '@noble/hashes/utils.js'];

// R3.3: globals core must never touch (time, randomness, I/O, logging).
const CORE_BANNED_GLOBALS = [
  'Date',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'process',
  'window',
  'document',
  'crypto',
  'performance',
  'setTimeout',
  'setInterval',
  'console',
  'globalThis',
  'self',
].map((name) => ({ name, message: `Core is pure: "${name}" is not allowed (foundation R3.3).` }));

const MATH_RANDOM = {
  object: 'Math',
  property: 'random',
  message: 'Core is pure: pass randomness in as an argument (foundation R3.3).',
};

const CORE_IMPORTS = {
  patterns: [
    {
      // Anything that is not a sibling file (./name) or one of the allowed noble entry points.
      regex: `^(?!\\./[A-Za-z0-9._-]+$|${CORE_ALLOWED_IMPORTS.map((p) => p.replaceAll('.', '\\.')).join('$|')}$)`,
      message:
        'Core may import only its own files and @noble/hashes/sha2.js or @noble/hashes/utils.js (foundation R3.3).',
    },
  ],
};

const CORE_TEST_IMPORTS = {
  patterns: [
    {
      group: ['**/apps/*', '**/netlify/*', 'apps/*', 'netlify/*', '@clawback/*'],
      message: 'Core tests may not import from apps or functions (foundation R3.3).',
    },
  ],
};

// R3.4: Trusted Types friendly DOM writes only.
const WEB_BANNED_SYNTAX = [
  {
    selector: 'MemberExpression[property.name=/^(innerHTML|outerHTML|insertAdjacentHTML)$/]',
    message: 'Use text nodes or React; HTML sinks are banned (foundation R3.4).',
  },
  {
    selector: "MemberExpression[object.name='document'][property.name=/^(write|writeln)$/]",
    message: 'document.write is banned (foundation R3.4).',
  },
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message: 'dangerouslySetInnerHTML is banned (foundation R3.4).',
  },
  {
    selector: "Property[key.name='dangerouslySetInnerHTML']",
    message: 'dangerouslySetInnerHTML is banned (foundation R3.4).',
  },
  { selector: "CallExpression[callee.name='eval']", message: 'eval is banned (foundation R3.4).' },
  {
    selector: "NewExpression[callee.name='Function'], CallExpression[callee.name='Function']",
    message: 'new Function is banned (foundation R3.4).',
  },
];

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      '.lighthouseci/**',
      '.netlify/**',
      '.kiro/**',
      'demo/cases/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
    },
  },
  {
    files: ['**/*.mjs', 'scripts/**', 'e2e/**', 'test/**', '*.config.*', 'apps/web/*.{ts,mjs}'],
    languageOptions: { globals: { ...globals.node } },
  },
  // R3.5: no default exports in packages/*.
  {
    files: ['packages/**/*.{ts,tsx,mts,mjs}'],
    rules: {
      'no-restricted-exports': [
        'error',
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
    },
  },
  // R3.3: core source purity.
  {
    files: ['packages/core/src/**/*.ts'],
    ignores: ['packages/core/src/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', CORE_IMPORTS],
      'no-restricted-globals': ['error', ...CORE_BANNED_GLOBALS],
      'no-restricted-properties': ['error', MATH_RANDOM],
    },
  },
  // Core tests: node: built-ins allowed (test oracles), clock and randomness still banned.
  {
    files: ['packages/core/src/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', CORE_TEST_IMPORTS],
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'Core tests pass time in explicitly (foundation R3.3).' },
      ],
      'no-restricted-properties': ['error', MATH_RANDOM],
    },
  },
  // R3.4: web shell DOM sinks.
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...WEB_BANNED_SYNTAX],
      'no-eval': 'error',
      'no-new-func': 'error',
      '@typescript-eslint/no-implied-eval': 'error',
    },
  },
);
