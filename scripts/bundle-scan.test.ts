// foundation R6.6: a variable name from .env.example must not appear in the built bundle.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { envNames, findServerNames, PUBLIC_CLIENT_NAMES } from './bundle-scan.mjs';

const EXAMPLE = [
  '# comment',
  'AI_PROVIDER_API_KEY=',
  'AI_KILL_SWITCH=<on-or-off>',
  '',
  'APP_BASE_URL=<https-url>',
].join('\n');

describe('bundle-scan', () => {
  test('foundation R6.6: names are read from .env.example lines, comments and blanks skipped', () => {
    expect(envNames(EXAMPLE)).toEqual(['AI_PROVIDER_API_KEY', 'AI_KILL_SWITCH', 'APP_BASE_URL']);
  });

  test('foundation R6.6: a file that holds any listed name is reported with the name and path only', () => {
    const names = envNames(EXAMPLE);
    fc.assert(
      fc.property(
        fc.constantFrom(...names),
        fc.string({ maxLength: 20 }),
        fc.string({ maxLength: 20 }),
        (name, a, b) => {
          const hits = findServerNames(names, [
            { path: 'assets/clean.js', text: `${a}${b}` },
            { path: 'assets/leaky.js', text: `${a}process.env.${name}${b}` },
          ]);
          expect(hits).toEqual([{ path: 'assets/leaky.js', name }]);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R6.6: only the five public Firebase client names are skipped; the debug token name is scanned', () => {
    const text = [
      ...PUBLIC_CLIENT_NAMES.map((name) => `${name}=`),
      'VITE_APPCHECK_DEBUG_TOKEN=',
      'VITE_FIREBASE_OTHER=',
      'AI_KILL_SWITCH=<on-or-off>',
    ].join('\n');
    expect(envNames(text)).toEqual([
      'VITE_APPCHECK_DEBUG_TOKEN',
      'VITE_FIREBASE_OTHER',
      'AI_KILL_SWITCH',
    ]);
    expect([...PUBLIC_CLIENT_NAMES]).toEqual([
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_APP_ID',
      'VITE_FIREBASE_APPCHECK_SITE_KEY',
    ]);
    const hits = findServerNames(envNames(text), [
      { path: 'assets/ai.js', text: 'readEnv("VITE_FIREBASE_API_KEY")' },
      { path: 'assets/bad.js', text: 'x.VITE_APPCHECK_DEBUG_TOKEN' },
    ]);
    expect(hits).toEqual([{ path: 'assets/bad.js', name: 'VITE_APPCHECK_DEBUG_TOKEN' }]);
  });

  test('foundation R6.6: a bundle without any listed name passes', () => {
    expect(
      findServerNames(envNames(EXAMPLE), [{ path: 'a.js', text: 'console.log("hello")' }]),
    ).toEqual([]);
  });
});
