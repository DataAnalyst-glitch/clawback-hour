// foundation R6.6: a variable name from .env.example must not appear in the built bundle.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { envNames, findServerNames } from './bundle-scan.mjs';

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

  test('foundation R6.6: a bundle without any listed name passes', () => {
    expect(
      findServerNames(envNames(EXAMPLE), [{ path: 'a.js', text: 'console.log("hello")' }]),
    ).toEqual([]);
  });
});
